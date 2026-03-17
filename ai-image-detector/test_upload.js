const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

// Function to create a simple BMP image buffer
function createBMP(width, height) {
    const rowSize = Math.floor((24 * width + 31) / 32) * 4;
    const pixelArraySize = rowSize * height;
    const fileSize = 54 + pixelArraySize;
    const buffer = Buffer.alloc(fileSize);

    // Bitmap File Header
    buffer.write('BM', 0); // Signature
    buffer.writeUInt32LE(fileSize, 2); // File size
    buffer.writeUInt32LE(0, 6); // Reserved
    buffer.writeUInt32LE(54, 10); // Offset to pixel array

    // DIB Header (BITMAPINFOHEADER)
    buffer.writeUInt32LE(40, 14); // Header size
    buffer.writeInt32LE(width, 18); // Width
    buffer.writeInt32LE(height, 22); // Height
    buffer.writeUInt16LE(1, 26); // Planes
    buffer.writeUInt16LE(24, 28); // Bits per pixel
    buffer.writeUInt32LE(0, 30); // Compression (BI_RGB)
    buffer.writeUInt32LE(pixelArraySize, 34); // Image size
    // Rest is 0 (Resolution, Colors)

    // Pixel Data (Red)
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const offset = 54 + (height - 1 - y) * rowSize + x * 3;
            buffer.writeUInt8(0, offset);     // Blue
            buffer.writeUInt8(0, offset + 1); // Green
            buffer.writeUInt8(255, offset + 2); // Red
        }
    }
    return buffer;
}

async function testUpload() {
    const testFilePath = path.join(__dirname, 'test_image.bmp');

    // Create a 100x100 BMP file
    console.log('Generating sample BMP image...');
    const buffer = createBMP(100, 100);
    fs.writeFileSync(testFilePath, buffer);
    console.log('Sample image generated.');

    console.log('Created test image at:', testFilePath);

    try {
        const form = new FormData();
        form.append('image', fs.createReadStream(testFilePath));

        console.log('Sending request to http://localhost:3000/check-image...');
        const response = await axios.post('http://localhost:3000/check-image', form, {
            headers: {
                ...form.getHeaders()
            }
        });

        console.log('Response status:', response.status);
        console.log('Response data:', response.data);

        if (response.data && response.data.ai_probability !== undefined) {
            console.log('SUCCESS: AI probability returned.');
        } else {
            console.log('FAILURE: Unexpected response format.');
        }

    } catch (error) {
        console.error('Error during upload test:', error.message);
        if (error.response) {
            console.error('Response data:', error.response.data);
        }
    } finally {
        // Cleanup
        if (fs.existsSync(testFilePath)) {
            fs.unlinkSync(testFilePath);
            console.log('Deleted test image.');
        }
    }
}

testUpload();
