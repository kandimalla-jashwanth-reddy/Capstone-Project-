import requests
import sys

def test_health():
    try:
        response = requests.get('http://localhost:5000/health')
        print(f"Health Check: {response.json()}")
    except Exception as e:
        print(f"Health Check Failed: {e}")

def test_analyze(image_path):
    try:
        with open(image_path, 'rb') as f:
            files = {'image': f}
            response = requests.post('http://localhost:5000/analyze', files=files)
            print("Detection Results:")
            print(response.json())
    except Exception as e:
        print(f"Analysis Failed: {e}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python test_api.py <image_path> or 'health'")
    elif sys.argv[1] == 'health':
        test_health()
    else:
        test_analyze(sys.argv[1])
