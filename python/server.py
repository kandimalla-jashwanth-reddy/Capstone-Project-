from flask import Flask, request, jsonify
from flask_cors import CORS
from detector import IssueDetector
import os
import uuid

app = Flask(__name__)
CORS(app) # Enable CORS for frontend/backend communication

# Initialize detector
# Note: In production, you might want to load different models for different issues
# or one multi-class model.
detector = IssueDetector('yolov8n.pt') 

UPLOAD_FOLDER = 'uploads'
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

@app.route('/analyze', methods=['POST'])
def analyze_image():
    if 'image' not in request.files:
        return jsonify({"error": "No image uploaded"}), 400
    
    file = request.files['image']
    if file.filename == '':
        return jsonify({"error": "No filename"}), 400

    # Save file temporarily
    filename = f"{uuid.uuid4()}_{file.filename}"
    filepath = os.path.join(UPLOAD_FOLDER, filename)
    file.save(filepath)

    try:
        # Run detection
        analysis = detector.detect(filepath)
        
        return jsonify({
            "status": "success",
            "identified_category": analysis['identified_category'],
            "detections": analysis['detections'],
            "image_id": filename
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        # Clean up can be handled here or by a background task
        pass

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy"})

if __name__ == '__main__':
    # Run the server on port 5000
    app.run(host='0.0.0.0', port=5000, debug=True)
