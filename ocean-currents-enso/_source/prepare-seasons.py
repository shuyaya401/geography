"""Optional rebuild of data/seasons.b64 from the local research archive.
Run: python prepare-seasons.py <02_模型工程与研究.zip> (numpy, netCDF4).
The HTML build only needs the supplied payload, not Python or the archive.
"""
from pathlib import Path
import base64, gzip, io, json, sys, zipfile, struct
import numpy as np
from netCDF4 import Dataset, num2date

data = Path(__file__).resolve().parent / "data"
archive = zipfile.ZipFile(sys.argv[1])

def source(end):
    [path] = [name for name in archive.namelist() if name.endswith("/" + end)]
    return archive.read(path)

def load(n):
    return gzip.decompress(base64.b64decode((data / (n + ".b64")).read_bytes()))

def nc(file):
    return Dataset(file, memory=source(file))

def values(ds, key):
    return np.ma.asarray(ds[key][:], dtype=np.float64).filled(np.nan)

def currents(tag):
    # GODAS 5 m, archive 1° x 1/3° grid. Recover the original 0.0001 m/s precision.
    with np.load(io.BytesIO(source(tag + "_GODAS_5m.npz")), allow_pickle=False) as f:
        assert np.array_equal(f["lon_velocity"], np.arange(1,361))
        y = f["lat_velocity"]
        rows = np.argmin(abs(y[:,None] - np.arange(-74,66)[None,:]), axis=0)
        assert np.max(abs(y[rows] - np.arange(-74,66))) < .18
        uv = np.stack([np.roll(f[k][rows], 1, axis=1) for k in ("u_m_s","v_m_s")], axis=-1)
        uv = np.round(uv.astype("f8"), 4)
        assert np.nanmax(abs(uv)) < 1.69 and uv.shape == (140,360,2)
        return np.where(np.isfinite(uv), np.rint(uv * 75), -128).astype("i1").tobytes()

with nc("ersst.1991-2020.nc") as ds:
    lat = values(ds,"lat")
    lon = values(ds,"lon")
    ref = values(ds,"sst")[:,np.argsort(lat),:]
    assert ref.shape == (12,89,180) and np.array_equal(np.sort(lat),np.arange(-88,89,2))
    assert np.array_equal(lon,np.arange(0,360,2))

def temps(tag):
    with nc("ersst." + tag + ".nc") as ds:
        t = num2date(ds["time"][0],ds["time"].units)
        assert t.strftime("%Y%m") == tag
        sort = np.argsort(values(ds,"lat"))
        sst = values(ds,"sst")[0,0][sort,:]
        assert np.array_equal(values(ds,"lon"),lon)
        assert np.array_equal(values(ds,"lat")[sort],np.sort(lat))
        assert -5 < np.nanmin(sst) and np.nanmax(sst) < 40
        # Same reference and two-decimal convention as the three December grids.
        return [[round(float(x),2) if np.isfinite(x) else None for x in grid.ravel()]
                for grid in (sst, sst - ref[t.month-1])]

# Check against the original, independently packed December reference.
ocean = json.loads(load("ocean"))["climate"]["201312"]
assert load("currents")[:100800] == currents("201312")
assert temps("201312") == [ocean["world"][key] for key in ("sst","ssta")]
indices = json.loads(source("模型图层.json"))["indices"]
assert indices["201312"][7] == ocean["nino"]
out = bytearray(b"SEA1")
for tag in ("201301","201307"):
    out.extend(struct.pack("<Ih", int(tag), round(indices[tag][7] * 100)))
    out.extend(currents(tag))
    for row in temps(tag):
        assert len(row) == 89 * 180
        out.extend(np.array([round(n * 100) if n is not None else -32768 for n in row],dtype="<i2").tobytes())
assert len(out) == 4+2*(6+100800+2*89*180*2)
payload = base64.b64encode(gzip.compress(out,compresslevel=9,mtime=0))
(data/"seasons.b64").write_bytes(payload)
print("Verified December grids and packed January and July 2013.", len(payload))

