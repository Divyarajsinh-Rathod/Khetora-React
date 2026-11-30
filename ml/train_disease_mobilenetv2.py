"""
Reproducible PyTorch MobileNetV2 Transfer-Learning & ONNX Export Pipeline
for AI Crop, Plant & Disease Doctor.

Dataset layout expected (ImageFolder format, e.g., PlantVillage + custom flowers/fruits/vegetables):
  ml/data/plant_disease_dataset/
    train/<class_name>/*.jpg
    val/<class_name>/*.jpg        (optional — auto-split 70/15/15 if only single root folder provided)
    test/<class_name>/*.jpg

Requires: torch, torchvision, onnx (install via pip when training locally or on GPU).
The exported ONNX file (ml/models/plant_disease_mobilenetv2.onnx) runs directly in
Python 3.14 via OpenCV DNN (cv2.dnn.readNetFromONNX) with zero PyTorch runtime dependency!
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DEFAULT_DATASET = BASE_DIR / "data" / "plant_disease_dataset"
MODELS_DIR = BASE_DIR / "models"


def train_and_export(data_dir: Path, epochs: int = 8, batch_size: int = 32, lr: float = 3e-4) -> None:
    try:
        import numpy as np
        import torch
        import torch.nn as nn
        from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score, precision_score, recall_score
        from torch.utils.data import DataLoader, Subset
        from torchvision import datasets, models, transforms
    except ImportError as exc:
        raise SystemExit(
            f"Missing training dependency ({exc}). Install PyTorch + torchvision + onnx:\n"
            "  pip install torch torchvision onnx scikit-learn"
        ) from exc

    if not data_dir.exists():
        raise SystemExit(
            f"Dataset folder not found: {data_dir}\n"
            "Download PlantVillage (or a multi-crop ImageFolder dataset) into ml/data/plant_disease_dataset/."
        )

    img_size = 224
    train_tfms = transforms.Compose([
        transforms.RandomResizedCrop(img_size, scale=(0.75, 1.0)),
        transforms.RandomHorizontalFlip(),
        transforms.RandomVerticalFlip(p=0.2),
        transforms.ColorJitter(brightness=0.15, contrast=0.15, saturation=0.15),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])
    eval_tfms = transforms.Compose([
        transforms.Resize(256),
        transforms.CenterCrop(img_size),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])

    if (data_dir / "train").exists() and (data_dir / "test").exists():
        train_ds = datasets.ImageFolder(data_dir / "train", transform=train_tfms)
        val_ds = datasets.ImageFolder(data_dir / "val" if (data_dir / "val").exists() else data_dir / "test", transform=eval_tfms)
        test_ds = datasets.ImageFolder(data_dir / "test", transform=eval_tfms)
        class_names = train_ds.classes
    else:
        full_ds = datasets.ImageFolder(data_dir)
        class_names = full_ds.classes
        rng = np.random.default_rng(42)
        indices = np.arange(len(full_ds))
        rng.shuffle(indices)
        n_train = int(0.70 * len(indices))
        n_val = int(0.15 * len(indices))
        train_ds = Subset(datasets.ImageFolder(data_dir, transform=train_tfms), indices[:n_train])
        val_ds = Subset(datasets.ImageFolder(data_dir, transform=eval_tfms), indices[n_train:n_train + n_val])
        test_ds = Subset(datasets.ImageFolder(data_dir, transform=eval_tfms), indices[n_train + n_val:])

    train_loader = DataLoader(train_ds, batch_size=batch_size, shuffle=True, num_workers=2)
    val_loader = DataLoader(val_ds, batch_size=batch_size, shuffle=False, num_workers=2)
    test_loader = DataLoader(test_ds, batch_size=batch_size, shuffle=False, num_workers=2)

    device = torch.device("mps" if torch.backends.mps.is_available() else "cuda" if torch.cuda.is_available() else "cpu")
    model = models.mobilenet_v2(weights=models.MobileNet_V2_Weights.DEFAULT)
    model.classifier[1] = nn.Linear(model.last_channel, len(class_names))
    model = model.to(device)

    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=1e-4)

    best_val_acc = 0.0
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    best_ckpt = MODELS_DIR / "plant_disease_mobilenetv2_best.pt"

    for epoch in range(1, epochs + 1):
        model.train()
        for images, labels in train_loader:
            images, labels = images.to(device), labels.to(device)
            optimizer.zero_grad()
            loss = criterion(model(images), labels)
            loss.backward()
            optimizer.step()

        model.eval()
        val_preds, val_true = [], []
        with torch.no_grad():
            for images, labels in val_loader:
                logits = model(images.to(device))
                val_preds.extend(logits.argmax(dim=1).cpu().tolist())
                val_true.extend(labels.tolist())
        val_acc = accuracy_score(val_true, val_preds)
        print(f"Epoch {epoch}/{epochs} | Val Accuracy: {val_acc:.4f}")
        if val_acc >= best_val_acc:
            best_val_acc = val_acc
            torch.save(model.state_dict(), best_ckpt)

    model.load_state_dict(torch.load(best_ckpt, map_location=device))
    model.eval()
    test_preds, test_true = [], []
    with torch.no_grad():
        for images, labels in test_loader:
            logits = model(images.to(device))
            test_preds.extend(logits.argmax(dim=1).cpu().tolist())
            test_true.extend(labels.tolist())

    metrics = {
        "architecture": "MobileNetV2 (ImageNet pretrained transfer learning)",
        "num_classes": len(class_names),
        "classes": class_names,
        "test_accuracy": round(float(accuracy_score(test_true, test_preds)), 4),
        "macro_precision": round(float(precision_score(test_true, test_preds, average="macro", zero_division=0)), 4),
        "macro_recall": round(float(recall_score(test_true, test_preds, average="macro", zero_division=0)), 4),
        "macro_f1": round(float(f1_score(test_true, test_preds, average="macro", zero_division=0)), 4),
        "confusion_matrix": confusion_matrix(test_true, test_preds).tolist(),
        "classification_report": classification_report(test_true, test_preds, target_names=class_names, output_dict=True, zero_division=0),
    }

    cpu_model = model.to("cpu").eval()
    dummy = torch.randn(1, 3, img_size, img_size)
    onnx_path = MODELS_DIR / "plant_disease_mobilenetv2.onnx"
    torch.onnx.export(cpu_model, dummy, onnx_path, input_names=["image"], output_names=["logits"], opset_version=14)
    (MODELS_DIR / "plant_disease_classes.json").write_text(json.dumps(class_names, indent=2), encoding="utf-8")
    (MODELS_DIR / "disease_metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(f"Exported ONNX model to {onnx_path} | Test Accuracy: {metrics['test_accuracy']} | Macro F1: {metrics['macro_f1']}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train MobileNetV2 crop disease classifier and export to ONNX.")
    parser.add_argument("--data-dir", type=Path, default=DEFAULT_DATASET)
    parser.add_argument("--epochs", type=int, default=8)
    parser.add_argument("--batch-size", type=int, default=32)
    args = parser.parse_args()
    train_and_export(args.data_dir, epochs=args.epochs, batch_size=args.batch_size)
