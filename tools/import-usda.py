"""Regenerate the offline subset from the reviewed April 2018 SR Legacy CSV zip."""
import csv
import hashlib
import io
import json
import sys
import zipfile
from pathlib import Path

archive = Path(sys.argv[1])
if hashlib.sha256(archive.read_bytes()).hexdigest() != "b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0":
    raise ValueError("Unreviewed USDA archive")
source = zipfile.ZipFile(archive)
def rows(name):
    return csv.DictReader(io.TextIOWrapper(source.open("FoodData_Central_sr_legacy_food_csv_2018-04/" + name + ".csv"), encoding="utf-8"))

wanted = Path(__file__).with_name("usda-ids.txt").read_text().split()
mapping = {"1003":"protein","1004":"fat","1005":"carbs","1008":"energy","1079":"fibre","1093":"sodium","1258":"saturatedFat","2000":"sugar"}
foods = {}
for row in rows("food"):
    code = row["fdc_id"]
    if code in wanted:
        if row["data_type"] != "sr_legacy_food" or not row["publication_date"]:
            raise ValueError(code)
        name = row["description"].split(" (Includes foods for USDA")[0]
        foods[code] = dict(name=name,basis=100,amount=100,values={},source=dict(id=code,revision=row["publication_date"],dataset="USDA SR Legacy 2018",license="CC0"))
for row in rows("food_nutrient"):
    code = row["fdc_id"]
    if code in foods and row["nutrient_id"] in mapping and row["amount"]:
        foods[code]["values"][mapping[row["nutrient_id"]]] = float(row["amount"])
if len(foods)!=100 or len(wanted)!=100 or any(len(f["name"])>100 or "energy" not in f["values"] for f in foods.values()):
    raise ValueError("Check selected records")
output = Path("apps/mobile/src/features/catalogue/usda.json")
output.parent.mkdir(parents=True,exist_ok=True)
output.write_text(json.dumps([foods[i] for i in wanted],ensure_ascii=False,indent=2)+"\n")
