import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

class SovereignGalaxy {
    constructor() {
        this.container = document.getElementById('galaxy-container');
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        
        this.mouseX = 0; this.mouseY = 0;
        this.targetX = 0; this.targetY = 0;

        this.init();
    }

    init() {
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        
        // --- CALIBRATED TONE MAPPING ---
        // Exposure set to 0.8 to prevent "white-out" in the dense core
        this.renderer.toneMapping = THREE.ReinhardToneMapping;
        this.renderer.toneMappingExposure = 0.8; 
        
        this.container.appendChild(this.renderer.domElement);
        this.camera.position.set(0, 3, 8);

        this.setupPostProcessing();
        this.generateSingularity();
        this.generateGalaxy();
        this.setupInteractions();
        this.animate();

        window.addEventListener('resize', () => this.onResize());
    }

    setupPostProcessing() {
        this.composer = new EffectComposer(this.renderer);
        this.composer.addPass(new RenderPass(this.scene, this.camera));
        
        // Optimized Bloom: Reduced strength (1.2) and increased threshold (0.25)
        // This ensures only the highest-energy particles glow, preserving core structure
        this.bloomPass = new UnrealBloomPass(
            new THREE.Vector2(window.innerWidth, window.innerHeight), 
            1.2, 0.5, 0.25 
        );
        this.composer.addPass(this.bloomPass);
    }

    generateSingularity() {
        // Event Horizon with high-definition geometry
        const ehGeo = new THREE.SphereGeometry(0.2, 64, 64);
        const ehMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        this.blackHole = new THREE.Mesh(ehGeo, ehMat);
        this.scene.add(this.blackHole);

        // Volumetric Accretion Core (The "Haze")
        const coronaGeo = new THREE.SphereGeometry(0.55, 64, 64);
        this.coronaMat = new THREE.ShaderMaterial({
            uniforms: {
                viewVector: { type: "v3", value: this.camera.position },
                glowColor: { type: "c", value: new THREE.Color(0xff8800) }
            },
            vertexShader: `
                varying float intensity;
                void main() {
                    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
                    vec3 vNormal = normalize( normalMatrix * normal );
                    intensity = pow( 0.6 - dot( vNormal, vec3( 0, 0, 1.0 ) ), 3.0 );
                }
            `,
            fragmentShader: `
                uniform vec3 glowColor;
                varying float intensity;
                void main() {
                    gl_FragColor = vec4( glowColor, 1.0 ) * intensity;
                }
            `,
            side: THREE.BackSide,
            blending: THREE.AdditiveBlending,
            transparent: true
        });
        this.corona = new THREE.Mesh(coronaGeo, this.coronaMat);
        this.scene.add(this.corona);
    }

    generateGalaxy() {
        const count = 250000;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);

        const colorInside = new THREE.Color('#ffcc66'); // Softer Golden Core
        const colorOutside = new THREE.Color('#3366ff'); // Deep Stellar Blue

        for(let i = 0; i < count; i++) {
            const i3 = i * 3;
            const radius = Math.random() * 5;
            const spin = radius * 1.5;
            const branch = ((i % 3) / 3) * Math.PI * 2;

            // Stochastic Calculus for chaotic dispersion
            const rX = Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? 1 : -1) * 0.3 * radius;
            const rY = Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? 1 : -1) * 0.15 * radius;
            const rZ = Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? 1 : -1) * 0.3 * radius;

            positions[i3    ] = Math.cos(branch + spin) * radius + rX;
            positions[i3 + 1] = rY * (0.2 / (radius + 0.5)); // Flatter core profile
            positions[i3 + 2] = Math.sin(branch + spin) * radius + rZ;

            const mixedColor = colorInside.clone().lerp(colorOutside, radius / 5);
            colors[i3    ] = mixedColor.r;
            colors[i3 + 1] = mixedColor.g;
            colors[i3 + 2] = mixedColor.b;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        this.points = new THREE.Points(geometry, new THREE.PointsMaterial({
            size: 0.005,
            sizeAttenuation: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            vertexColors: true,
            transparent: true,
            opacity: 0.8
        }));
        this.scene.add(this.points);
    }

    setupInteractions() {
        window.addEventListener('mousemove', (e) => {
            this.mouseX = (e.clientX / window.innerWidth) - 0.5;
            this.mouseY = (e.clientY / window.innerHeight) - 0.5;
        });
    }

    onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.composer.setSize(window.innerWidth, window.innerHeight);
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        this.targetX += (this.mouseX - this.targetX) * 0.05;
        this.targetY += (this.mouseY - this.targetY) * 0.05;

        this.points.rotation.y += 0.0004;
        this.corona.rotation.y -= 0.001;
        
        this.camera.position.x = this.targetX * 5;
        this.camera.position.y = 3 + (this.targetY * -4);
        this.camera.lookAt(0, 0, 0);

        this.composer.render();
    }
}

new SovereignGalaxy();
