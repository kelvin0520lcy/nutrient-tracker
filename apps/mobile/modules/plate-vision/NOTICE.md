# On-device food recognition

Google AIY Vision Classifier Food V1, TensorFlow Lite version 1. [Google model card and download](https://www.kaggle.com/models/google/aiy/tfLite/vision-classifier-food-v1/1). Distributed under the [Apache License 2.0](LICENSE). The Google model is unchanged. plate-labels.txt is its embedded probability-labels-en.txt. Use only with photos of food. The model predicts dish categories and may be less accurate for regional food. It cannot weigh ingredients, detect allergens or determine whether food is safe to eat.

The Android implementation uses the LiteRT 1.4.2 Interpreter. Input is a 192 × 192 RGB crop. Output is a 2,024-element quantized distribution. No network access is used.
