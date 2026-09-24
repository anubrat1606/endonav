"""Case-level train/val/test split of the GLENDA annotated subset, converted to YOLO format
for a binary (lesion vs. no-lesion) detector.

Why case-level, not frame- or video-level: filenames encode `c_<case>_v_(video_<id>.mp4)_f_<n>`.
54 of the 102 cases have more than one video under them (same patient/procedure), so splitting by
video alone would still leak — see docs/DATASET.md. Splitting by case is the safe unit.

Usage:
    python training/prepare_dataset.py --config training/config.yaml
"""

import argparse
import json
import random
import shutil
from collections import defaultdict
from pathlib import Path

import yaml

FILENAME_RE_CASE = "c_"  # filenames look like c_<case>_v_(video_<id>.mp4)_f_<frame>.jpg


def parse_case_id(filename: str) -> str:
    # "c_100_v_(video_3062.mp4)_f_1458.jpg" -> "100"
    assert filename.startswith(FILENAME_RE_CASE), f"unexpected filename shape: {filename}"
    return filename.split("_", 2)[1]


def case_level_split(case_ids: list[str], train: float, val: float, seed: int) -> dict[str, str]:
    unique_cases = sorted(set(case_ids))
    rng = random.Random(seed)
    rng.shuffle(unique_cases)

    n = len(unique_cases)
    n_train = round(n * train)
    n_val = round(n * val)

    assignment = {}
    for i, case in enumerate(unique_cases):
        if i < n_train:
            assignment[case] = "train"
        elif i < n_train + n_val:
            assignment[case] = "val"
        else:
            assignment[case] = "test"
    return assignment


def coco_bbox_to_yolo(bbox: list[float], img_w: int, img_h: int) -> tuple[float, float, float, float]:
    x, y, w, h = bbox
    x_center = (x + w / 2) / img_w
    y_center = (y + h / 2) / img_h
    return x_center, y_center, w / img_w, h / img_h


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", default="training/config.yaml")
    args = parser.parse_args()

    with open(args.config) as f:
        config = yaml.safe_load(f)
    raw_dir = Path("data/raw/glenda_v1.5_classes/Glenda_v1.5_classes")
    out_dir = Path(config["dataset"]["processed_dir"])
    split_cfg = config["dataset"]["split"]

    with open(raw_dir / "coco.json") as f:
        coco = json.load(f)
    annots_by_image = defaultdict(list)
    for ann in coco["annotations"]:
        annots_by_image[ann["image_id"]].append(ann)

    case_ids = [parse_case_id(img["file_name"]) for img in coco["images"]]
    split_of_case = case_level_split(
        case_ids, split_cfg["train"], split_cfg["val"], split_cfg["seed"]
    )

    if out_dir.exists():
        shutil.rmtree(out_dir)
    for split in ("train", "val", "test"):
        (out_dir / split / "images").mkdir(parents=True, exist_ok=True)
        (out_dir / split / "labels").mkdir(parents=True, exist_ok=True)

    counts = defaultdict(int)
    case_counts = defaultdict(set)
    for img in coco["images"]:
        case = parse_case_id(img["file_name"])
        split = split_of_case[case]
        counts[split] += 1
        case_counts[split].add(case)

        src = raw_dir / img["path"]
        dst_img = out_dir / split / "images" / img["file_name"]
        shutil.copy(src, dst_img)

        label_lines = []
        for ann in annots_by_image[img["id"]]:
            xc, yc, w, h = coco_bbox_to_yolo(ann["bbox"], img["width"], img["height"])
            # binary task (see docs/PLAN.md): every pathology class collapses to class 0
            label_lines.append(f"0 {xc:.6f} {yc:.6f} {w:.6f} {h:.6f}")

        dst_label = out_dir / split / "labels" / (Path(img["file_name"]).stem + ".txt")
        dst_label.write_text("\n".join(label_lines))

    data_yaml = {
        "path": str(out_dir.resolve()),
        "train": "train/images",
        "val": "val/images",
        "test": "test/images",
        "names": {0: "suspicious_region"},
    }
    (out_dir / "data.yaml").write_text(yaml.dump(data_yaml, sort_keys=False))

    print("Case-level split (by number of cases, not images — image counts follow below):")
    for split in ("train", "val", "test"):
        print(f"  {split}: {len(case_counts[split])} cases, {counts[split]} images")
    print(f"\nWrote YOLO-format dataset to {out_dir}/ (data.yaml included)")


if __name__ == "__main__":
    main()
