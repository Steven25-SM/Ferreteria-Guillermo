# Modelo de búsqueda visual

Modelo: Xenova/clip-vit-base-patch32 (CLIP de OpenAI, conversión ONNX compatible con Transformers.js), variante q8 de la parte visual. Se usa para comparar una imagen con las fotografías del catálogo, sin identificar de forma infalible marca, tamaño, modelo o producto.

Fuente y licencia del modelo: https://huggingface.co/Xenova/clip-vit-base-patch32 (MIT). Referencia del modelo original: https://github.com/openai/CLIP.

La aplicación ejecuta la inferencia en un Web Worker del navegador. No envía las fotografías de búsqueda a un servicio externo de IA. La primera consulta descarga alrededor de 115 MB de modelo y motor WebAssembly desde este servidor. El índice de catálogo `visual-index.json` contiene descriptores de las 63 fotografías existentes; las imágenes nuevas se pueden calcular al consultar el catálogo.

Los pesos ONNX no se incluyen en Git. Antes de compilar la web, descarga `vision_model_quantized.onnx` de https://huggingface.co/Xenova/clip-vit-base-patch32/resolve/main/onnx/vision_model_quantized.onnx y guárdalo en `Xenova/clip-vit-base-patch32/onnx/vision_model_quantized.onnx` dentro de esta carpeta. Los archivos de configuración y el índice sí están versionados.

El parecido visual no representa una probabilidad de que sea el mismo artículo. Confirma el código, marca y presentación antes de registrar ventas o modificar existencias.
