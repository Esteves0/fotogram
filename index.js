const video = document.getElementById('camera');
const photos = document.getElementById('photos');

// Carregar os modelos da IA e iniciar a câmara
async function carregarModelosESemearCamera() {
    try {
        await faceapi.nets.tinyFaceDetector.loadFromUri('./models');
        await faceapi.nets.faceLandmark68Net.loadFromUri('./models');
        startCamera();
    } catch (error) {
        console.error('Erro ao carregar modelos da IA:', error);
        alert('Erro ao carregar os modelos. Verifica a consola.');
    }
}

// Iniciar a câmara web
async function startCamera(){
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert('Erro: O navegador bloqueou a câmara. Tens de usar o Live Server!');
        return;
    }
    try{
        const stream = await navigator.mediaDevices.getUserMedia({video: true});
        video.srcObject = stream;
        video.play();
    }
    catch (error){
        alert('Erro ao aceder à câmara: ' + error.message);
    }
}

carregarModelosESemearCamera();

// --- CARREGAMENTO DOS PNGs DOS FILTROS (NA PASTA 'imagens') ---
const imgAviador = new Image(); 
imgAviador.src = './imagens/chapeu-aviador.png';

const imgSteve = new Image(); 
imgSteve.src = './imagens/steve.jpg';

const imgBigode = new Image(); 
imgBigode.src = './imagens/bigode.png';

const imgCoracao = new Image(); 
imgCoracao.src = './imagens/coracoes.png';

const imgOculos = new Image(); 
imgOculos.src = './imagens/oculos.png';

const filtrosIA = ['aviador', 'steve', 'bigode', 'coracao', 'oculos'];

// --- FUNÇÃO PARA CAPTURAR A FOTOGRAFIA ---
async function capturarFoto(efeito){
    const photo = document.createElement('canvas');
    photo.width = video.videoWidth || 640;
    photo.height = video.videoHeight || 480;
    const context = photo.getContext('2d');

    // Espelha a imagem para não ficar invertida (efeito espelho)
    context.translate(photo.width, 0);
    context.scale(-1, 1);

    // 1. SE O EFEITO FOR UM DOS FILTROS DE IA COM PNG
    if (filtrosIA.includes(efeito)) {
        // Primeiro desenha a foto original da câmara
        context.drawImage(video, 0, 0, photo.width, photo.height);

        // Pede para a IA encontrar o rosto nesta foto tirada
        const deteccoes = await faceapi.detectAllFaces(video, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks();

        if (deteccoes.length > 0) {
            const rosto = deteccoes[0];
            const landmarks = rosto.landmarks;
            const box = rosto.detection.box; 

            const olhoEsq = landmarks.getLeftEye();
            const olhoDir = landmarks.getRightEye();
            const nariz = landmarks.getNose();
            const boca = landmarks.getMouth();

            if (efeito === 'aviador') {
                const largura = box.width * 1.5;
                const altura = largura * (imgAviador.height / imgAviador.width);
                const x = box.x - (largura - box.width) / 2;
                const y = box.y - altura * 0.4;
                context.drawImage(imgAviador, x, y, largura, altura);
            }
            else if (efeito === 'steve') {
                const largura = box.width * 1.2; 
                const altura = largura * (imgSteve.height / imgSteve.width);
                const x = box.x - (largura - box.width) / 2;
                const y = box.y - (altura - box.height) / 2; 
                context.drawImage(imgSteve, x, y, largura, altura);
            }
            else if (efeito === 'bigode') {
                const larguraBoca = boca[6].x - boca[0].x;
                const largura = larguraBoca * 1.5; 
                const altura = largura * (imgBigode.height / imgBigode.width);
                const centroX = boca[0].x + larguraBoca / 2;
                const y = nariz[6].y - (altura * 0.4); 
                context.drawImage(imgBigode, centroX - largura / 2, y, largura, altura);
            }
            else if (efeito === 'coracao') {
                const tamanho = (olhoDir[3].x - olhoEsq[0].x) * 0.6; 
                context.drawImage(imgCoracao, olhoEsq[0].x - tamanho*0.2, olhoEsq[1].y - tamanho*0.6, tamanho, tamanho);
                context.drawImage(imgCoracao, olhoDir[0].x - tamanho*0.2, olhoDir[1].y - tamanho*0.6, tamanho, tamanho);
            }
            else if (efeito === 'oculos') {
                const largura = (olhoDir[3].x - olhoEsq[0].x) * 2.0; 
                const altura = largura * (imgOculos.height / imgOculos.width);
                const x = olhoEsq[0].x - (largura - (olhoDir[3].x - olhoEsq[0].x)) / 2;
                const y = olhoEsq[0].y - altura / 2; 
                context.drawImage(imgOculos, x, y, largura, altura);
            }
        } else {
            alert('Não consegui detetar o teu rosto na foto! Tenta novamente.');
        }
    } 
    
    // 2. LÓGICA DO DESFOQUE DE FUNDO (CÓDIGO ORIGINAL)
    else if (efeito === 'desfoque') {
        context.drawImage(video, 0, 0, photo.width, photo.height);
        const deteccoes = await faceapi.detectAllFaces(video, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks();

        if (deteccoes.length > 0) {
            const rosto = deteccoes[0].detection.box;
            const rostoCanvas = document.createElement('canvas');
            rostoCanvas.width = rosto.width;
            rostoCanvas.height = rosto.height;
            const rostoCtx = rostoCanvas.getContext('2d');

            const xCorrigido = photo.width - rosto.x - rosto.width;
            rostoCtx.drawImage(photo, xCorrigido, rosto.y, rosto.width, rosto.height, 0, 0, rosto.width, rosto.height);

            context.clearRect(0, 0, photo.width, photo.height);
            context.filter = 'blur(10px)';
            context.drawImage(video, 0, 0, photo.width, photo.height);
            context.filter = 'none';

            context.drawImage(rostoCanvas, xCorrigido, rosto.y);
        } else {
            context.filter = 'blur(3px)';
            context.drawImage(video, 0, 0, photo.width, photo.height);
        }
    } 
    
    // 3. EFEITOS BÁSICOS CSS (CINZENTO, BRILHO, ETC)
    else {
        switch(efeito){
            case 'cinza': context.filter = 'grayscale(100%)'; break;
            case 'antiga': context.filter = 'sepia(100%)'; break;
            case 'brilho': context.filter = 'brightness(700%)'; break;
            case 'saturacao': context.filter = 'saturate(200%)'; break;
            case 'opacidade': context.filter = 'opacity(50%)'; break;
            case 'inverter':
                context.scale(1, -1);
                context.translate(0, -photo.height);
                break;
        }
        context.drawImage(video, 0, 0, photo.width, photo.height);
    }

    // Por fim, adiciona a foto gerada à galeria na página
    photos.appendChild(photo);
}