# 🕺 Visor 3D - Mixamo Animations Experience

Un visor interactivo de modelos 3D desarrollado con **Three.js**, que permite visualizar animaciones complejas de Mixamo con transiciones suaves, un entorno inmersivo de 360 grados y una interfaz de usuario moderna.

![Three.js](https://img.shields.io/badge/Three.js-Black?style=for-the-badge&logo=three.dot-js)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)

---

## 🌟 Características Principales

-   **Modelo Base:** Uso del archivo `DancingTwerk.fbx` como modelo con skin/texturas.
-   **Sistema de Animaciones:** Integración de múltiples clips de Mixamo (`SwingToLand`, `LowCrawl`, `Thriller`, `Robot`) con transiciones suaves (fading).
-   **Entorno Inmersivo:**
    -   **Skybox 360°:** Fondo panorámico envolvente para una experiencia 3D total.
    -   **Suelo Texturizado:** Aplicación de mapas de textura con repetición (mosaico).
-   **Audio Espacial:** Música de fondo controlada por el usuario con un sistema de audio integrado en la escena.
-   **Interfaz Deslumbrante:** UI tipo *Glassmorphism* (cristal esmerilado) usando Bootstrap 5 y FontAwesome.

---

## 📂 Estructura del Proyecto

```text
├── index.html              # Archivo principal (Estructura y UI)
├── assets/
│   ├── css/
│   │   └── styles.css      # Estilos modernos y efectos glass
│   ├── js/
│   │   └── main.js        # Lógica central de Three.js
│   ├── jsm/
│   │   └── models/         # Archivos .fbx (DancingTwerk, etc.)
│   ├── img/
│   │   ├── piso.jpg        # Textura del suelo
│   │   ├── entorno.jpg     # Imagen 360° para el cielo
│   │   └── favicon.png     # Icono de la pestaña
│   └── audio/
│       └── musica.mp3      # Banda sonora del proyecto