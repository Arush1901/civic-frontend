import * as tf from '@tensorflow/tfjs';

// 🔗 Teachable Machine model folder (MUST end with '/')
const MODEL_URL = 'https://teachablemachine.withgoogle.com/models/CQDQm4YcH/';

// 🏷️ Must match the labels in your Teachable Machine export (same order)
const LABELS = ['Garbage', 'Road', 'Light', 'Sewage'];

let model: tf.LayersModel | null = null;

// ✅ Load the model (Teachable Machine uses LayersModel)
export async function loadModel() {
  if (!model) {
    try {
      model = await tf.loadLayersModel(MODEL_URL + 'model.json');
      console.log('✅ Teachable Machine model loaded successfully');
    } catch (error) {
      console.error('❌ Error loading model:', error);
    }
  }
  return model;
}

// ✅ Predict category from uploaded image
export async function predictCategory(imageFile: File): Promise<string | null> {
  if (!model) await loadModel();
  if (!model) return null;

  const img = document.createElement('img');
  img.src = URL.createObjectURL(imageFile);

  return new Promise((resolve) => {
    img.onload = async () => {
      const tensor = tf.browser.fromPixels(img)
        .resizeBilinear([224, 224]) // Teachable Machine uses 224x224
        .expandDims(0)
        .div(255.0);

      const prediction = model!.predict(tensor) as tf.Tensor;
      const scores = prediction.dataSync();
      const maxIndex = scores.indexOf(Math.max(...scores));
      const label = LABELS[maxIndex] || 'Other';
      console.log('🧠 Prediction:', label, scores);
      resolve(label);
    };
  });
}
