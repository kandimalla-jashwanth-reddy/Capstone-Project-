import cv2
from ultralytics import YOLO
import os

class IssueDetector:
    def __init__(self, model_path='yolov8n.pt'):
        """
        Initialize the YOLO model.
        By default, it uses yolov8n.pt (Nano).
        For specific issue detection, replace with custom trained .pt files.
        """
        print(f"Loading model from {model_path}...")
        self.model = YOLO(model_path)

    def detect(self, image_path):
        """
        Runs detection on the given image path.
        Returns a list of detections with class names and confidence scores.
        """
        if not os.path.exists(image_path):
            return {"error": f"Image file not found: {image_path}"}

        results = self.model(image_path)
        
        detections = []
        identified_category = "OTHER"

        for result in results:
            boxes = result.boxes
            for box in boxes:
                cls_id = int(box.cls[0])
                label = self.model.names[cls_id].lower()
                conf = float(box.conf[0])
                bbox = box.xyxy[0].tolist()
                
                # Mapping for civic issues
                current_category = "OTHER"
                if any(word in label for word in ["pothole", "hole", "crack"]):
                    current_category = "POTHOLE"
                elif any(word in label for word in ["light", "lamp", "traffic light"]):
                    current_category = "STREETLIGHT"
                elif any(word in label for word in ["garbage", "trash", "bin", "plastic", "waste"]):
                    current_category = "GARBAGE"
                elif any(word in label for word in ["water", "leak", "pipe", "flooding"]):
                    current_category = "WATER"
                
                if current_category != "OTHER" and identified_category == "OTHER":
                    identified_category = current_category

                detections.append({
                    "label": label,
                    "category": current_category,
                    "confidence": conf,
                    "bbox": bbox
                })

        return {
            "detections": detections,
            "identified_category": identified_category
        }

if __name__ == "__main__":
    # Test script
    detector = IssueDetector()
    # Replace with a real image path to test locally
    # result = detector.detect('test.jpg')
    # print(result)
