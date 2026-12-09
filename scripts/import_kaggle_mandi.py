"""
Import Indian agricultural commodity prices from Kaggle
(`khandelwalmanas/daily-commodity-prices-india`) into MANDISETU.

Supports both CSV and Parquet files, state/commodity filtering, data-quality
validation reporting, and explicit historical provenance (`AGMARKNET_KAGGLE`).

Usage:
  pip install kagglehub[pandas-datasets] pyarrow requests
  python scripts/import_kaggle_mandi.py --state Maharashtra --commodity Onion Wheat Tomato --limit 200
  python scripts/import_kaggle_mandi.py --file-path 2025.parquet --state Maharashtra --limit 200 --dry-run
"""

import argparse
import glob
import os
import sys
import kagglehub
import pandas as pd
import requests


def main() -> None:
    parser = argparse.ArgumentParser(description="Import Kaggle India mandi prices into MANDISETU")
    parser.add_argument("--api-url", default="http://localhost:4000/api/v1")
    parser.add_argument("--phone", default="9800000000", help="Admin phone for auth")
    parser.add_argument("--password", default="Mandisetu@2026", help="Admin password")
    parser.add_argument("--file-path", default="", help="Optional single file inside dataset (e.g. 2025.parquet)")
    parser.add_argument("--state", default="Maharashtra", help="State filter (empty for all)")
    parser.add_argument("--commodity", nargs="*", default=["Onion", "Wheat", "Tomato"], help="Commodity filter")
    parser.add_argument("--limit", type=int, default=200, help="Max records to ingest")
    parser.add_argument("--dry-run", action="store_true", help="Validate & print quality report without ingesting")
    args = parser.parse_args()

    if args.file_path:
        print(f"Downloading {args.file_path} from khandelwalmanas/daily-commodity-prices-india...")
        target_path = kagglehub.dataset_download(
            "khandelwalmanas/daily-commodity-prices-india",
            path=args.file_path,
        )
        data_files = [target_path] if os.path.isfile(target_path) else []
    else:
        print("Downloading/locating dataset khandelwalmanas/daily-commodity-prices-india...")
        dataset_dir = kagglehub.dataset_download("khandelwalmanas/daily-commodity-prices-india")
        data_files = (
            glob.glob(os.path.join(dataset_dir, "**", "*.parquet"), recursive=True)
            + glob.glob(os.path.join(dataset_dir, "**", "*.csv"), recursive=True)
        )

    if not data_files:
        print("No CSV or Parquet files found in downloaded dataset.", file=sys.stderr)
        sys.exit(1)

    source_file = sorted(data_files)[-1]
    print(f"Reading {source_file}...")
    df = pd.read_parquet(source_file) if source_file.endswith(".parquet") else pd.read_csv(source_file)
    total_raw = len(df)

    col_map = {c.strip().lower().replace(" ", "_"): c for c in df.columns}

    def pick(*candidates: str) -> str:
        for cand in candidates:
            if cand in col_map:
                return col_map[cand]
        raise KeyError(f"None of {candidates} found in columns: {list(df.columns)}")

    c_comm = pick("commodity", "commodity_name")
    c_mkt = pick("market", "market_name")
    c_dist = pick("district", "district_name")
    c_state = pick("state", "state_name")
    c_grade = col_map.get("grade")
    c_min = pick("min_price", "min_x0020_price")
    c_max = pick("max_price", "max_x0020_price")
    c_modal = pick("modal_price", "modal_x0020_price")
    c_date = pick("arrival_date", "price_date", "date")

    if args.state:
        df = df[df[c_state].astype(str).str.strip().str.lower() == args.state.strip().lower()]
    if args.commodity:
        wanted = {c.strip().lower() for c in args.commodity}
        df = df[df[c_comm].astype(str).str.strip().str.lower().isin(wanted)]

    after_filter = len(df)
    missing_rows = int(df[[c_comm, c_mkt, c_min, c_max, c_modal, c_date]].isna().any(axis=1).sum())
    df = df.dropna(subset=[c_comm, c_mkt, c_min, c_max, c_modal, c_date]).copy()

    # Validate price invariants (0 <= min <= modal <= max)
    for col in (c_min, c_max, c_modal):
        df[col] = pd.to_numeric(df[col], errors="coerce")
    df = df.dropna(subset=[c_min, c_max, c_modal])
    valid_mask = (df[c_min] >= 0) & (df[c_min] <= df[c_modal]) & (df[c_modal] <= df[c_max])
    invalid_prices = int((~valid_mask).sum())
    df = df[valid_mask]

    dup_count = int(df.duplicated(subset=[c_state, c_dist, c_mkt, c_comm, c_date]).sum())
    df = df.drop_duplicates(subset=[c_state, c_dist, c_mkt, c_comm, c_date]).head(args.limit)

    print("\n=== Kaggle Historical Data Quality Report ===")
    print(f"Source file        : {os.path.basename(source_file)}")
    print(f"Total rows in file : {total_raw}")
    print(f"After filter       : {after_filter} (state={args.state or 'ALL'}, commodities={args.commodity})")
    print(f"Dropped missing    : {missing_rows}")
    print(f"Dropped invalid    : {invalid_prices}")
    print(f"Dropped duplicates : {dup_count}")
    print(f"Ready to ingest    : {len(df)} (marked HISTORICAL / isVerified=false)")

    if args.dry_run or len(df) == 0:
        print("\nSample rows:")
        print(df[[c_state, c_dist, c_mkt, c_comm, c_date, c_min, c_modal, c_max]].head(5))
        return

    records = [
        {
            "commodity": str(row[c_comm]).strip(),
            "market": str(row[c_mkt]).strip(),
            "district": str(row[c_dist]).strip(),
            "state": str(row[c_state]).strip(),
            "grade": str(row[c_grade]).strip() if c_grade and pd.notna(row[c_grade]) else "FAQ",
            "unit": "QUINTAL",
            "minPrice": float(row[c_min]),
            "maxPrice": float(row[c_max]),
            "modalPrice": float(row[c_modal]),
            "arrivalDate": str(row[c_date]).strip(),
        }
        for _, row in df.iterrows()
    ]

    login_res = requests.post(
        f"{args.api_url}/auth/login",
        json={"phone": args.phone, "password": args.password},
        timeout=15,
    )
    login_res.raise_for_status()
    token = login_res.json()["data"]["token"]

    ingest_res = requests.post(
        f"{args.api_url}/market-prices/ingest",
        headers={"Authorization": f"Bearer {token}"},
        json={"sourceCode": "AGMARKNET_KAGGLE", "records": records},
        timeout=60,
    )
    ingest_res.raise_for_status()
    print("Ingestion summary:", ingest_res.json()["data"])


if __name__ == "__main__":
    main()
