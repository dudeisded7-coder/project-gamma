import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import { Color, MathUtils, Object3D, PMREMGenerator } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export const HERO_VOLUMES = [
  {
    id: "physics-ncert",
    title: "NCERT Physics · Class XI",
    subtitle: "Official Chapters & Direct PDFs",
    color: "#24483e",
    accent: "#e2bd85",
    ribbon: "#b86b48",
    position: [-0.18, 0.02, 0.16],
    rotation: [0.1, -0.28, -0.05],
    scale: 1,
    speed: 0.68,
  },
  {
    id: "hcv-physics-vol1",
    title: "Concepts of Physics · H.C. Verma",
    subtitle: "22 Mechanics & Optics Chapters",
    color: "#8c4b34",
    accent: "#e5c694",
    ribbon: "#24483e",
    position: [1.18, -0.68, -0.82],
    rotation: [-0.12, 0.44, 0.14],
    scale: 0.62,
    speed: 0.54,
  },
  {
    id: "tanush-iit-jee-chemistry-vault",
    title: "IIT-JEE Chemistry Vault (114 Books)",
    subtitle: "Tanush Saha Repository · Direct Index",
    color: "#4a5347",
    accent: "#d7ad78",
    ribbon: "#a45b3e",
    position: [-1.24, 0.72, -1.36],
    rotation: [0.18, -0.58, -0.15],
    scale: 0.5,
    speed: 0.6,
  },
];

function detectSoftwareRenderer() {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "");
    return /SwiftShader|llvmpipe|Software Rasterizer|Microsoft Basic/i.test(renderer);
  } catch {
    return false;
  }
}

function SceneEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const env = new RoomEnvironment();
    const renderTarget = pmrem.fromScene(env, 0.04);
    scene.environment = renderTarget.texture;
    return () => {
      scene.environment = null;
      renderTarget.dispose();
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function ArmillaryRings({ reducedMotion }) {
  const outerRing = useRef(null);
  const innerRing = useRef(null);

  useFrame((_, delta) => {
    if (reducedMotion.current) return;
    if (outerRing.current) outerRing.current.rotation.z += delta * 0.065;
    if (innerRing.current) innerRing.current.rotation.y += delta * 0.085;
  });

  return (
    <group position={[-0.08, 0.02, -0.35]}>
      <mesh ref={outerRing} rotation={[Math.PI * 0.36, 0.25, 0]}>
        <torusGeometry args={[2.08, 0.012, 10, 96]} />
        <meshStandardMaterial color="#cfa468" roughness={0.28} metalness={0.86} transparent opacity={0.48} />
      </mesh>
      <mesh ref={innerRing} rotation={[-Math.PI * 0.28, -0.35, 0.4]}>
        <torusGeometry args={[1.64, 0.009, 10, 84]} />
        <meshStandardMaterial color="#8cb4a2" roughness={0.32} metalness={0.78} transparent opacity={0.36} />
      </mesh>
    </group>
  );
}

function FloatingMotes({ count = 28, reducedMotion }) {
  const meshRef = useRef(null);
  const dummy = useMemo(() => new Object3D(), []);
  const particles = useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      x: ((i * 1.73) % 5.4) - 2.7,
      y: ((i * 2.41) % 3.8) - 1.9,
      z: ((i * 1.19) % 3.2) - 2.0,
      phase: i * 0.71,
      speed: 0.25 + (i % 5) * 0.08,
      size: 0.014 + (i % 4) * 0.005,
    }));
  }, [count]);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = reducedMotion.current ? 0 : clock.getElapsedTime();
    particles.forEach((p, idx) => {
      dummy.position.set(
        p.x + Math.sin(t * p.speed + p.phase) * 0.14,
        p.y + Math.cos(t * (p.speed * 0.85) + p.phase) * 0.16,
        p.z,
      );
      const pulse = p.size * (0.85 + Math.sin(t * 1.2 + p.phase) * 0.18);
      dummy.scale.setScalar(pulse);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(idx, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#e7cf9e" emissive="#c69857" emissiveIntensity={0.45} roughness={0.3} />
    </instancedMesh>
  );
}

function BookVolume({ spec, isHovered, isSelected, onHover, onSelect, reducedMotion }) {
  const volume = useRef(null);
  const targetEmissive = useMemo(() => new Color("#2a1e10"), []);
  const zeroEmissive = useMemo(() => new Color("#000000"), []);
  const coverMatRef = useRef(null);

  useFrame(({ pointer }, delta) => {
    if (!volume.current) return;
    if (!reducedMotion.current) {
      const hoverBoost = isHovered || isSelected ? 0.16 : 0;
      volume.current.rotation.y = MathUtils.damp(
        volume.current.rotation.y,
        spec.rotation[1] + pointer.x * 0.14 + hoverBoost,
        3.5,
        delta,
      );
      volume.current.rotation.x = MathUtils.damp(
        volume.current.rotation.x,
        spec.rotation[0] - pointer.y * 0.08,
        3.5,
        delta,
      );
      const targetScale = spec.scale * (isHovered ? 1.055 : isSelected ? 1.03 : 1);
      volume.current.scale.setScalar(MathUtils.damp(volume.current.scale.x, targetScale, 5, delta));
    }
    if (coverMatRef.current) {
      coverMatRef.current.emissive.lerp(isHovered || isSelected ? targetEmissive : zeroEmissive, 0.12);
    }
  });

  return (
    <Float speed={reducedMotion.current ? 0 : spec.speed} rotationIntensity={0.04} floatIntensity={0.14}>
      <group
        ref={volume}
        position={spec.position}
        rotation={spec.rotation}
        scale={spec.scale}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(spec.id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onHover(null);
          document.body.style.cursor = "";
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(spec.id);
        }}
      >
        {/* Back Board */}
        <mesh position={[0, 0, -0.045]} castShadow receiveShadow>
          <boxGeometry args={[2.08, 2.76, 0.14]} />
          <meshStandardMaterial color={spec.color} roughness={0.68} metalness={0.14} />
        </mesh>
        {/* Aged Cream Page Block */}
        <mesh position={[0.045, 0, 0.048]} castShadow>
          <boxGeometry args={[1.93, 2.58, 0.13]} />
          <meshStandardMaterial color="#dfd4bc" roughness={0.9} metalness={0.02} />
        </mesh>
        {/* Front Board */}
        <mesh position={[0, 0, 0.132]} castShadow>
          <boxGeometry args={[2.06, 2.76, 0.044]} />
          <meshStandardMaterial ref={coverMatRef} color={spec.color} roughness={0.6} metalness={0.16} />
        </mesh>
        {/* Rounded Spine Bridge */}
        <mesh position={[-1.035, 0, 0.042]} castShadow>
          <cylinderGeometry args={[0.108, 0.108, 2.76, 16]} />
          <meshStandardMaterial color={spec.color} roughness={0.52} metalness={0.22} />
        </mesh>
        {/* Raised Spine Brass Bands */}
        {[-0.95, -0.35, 0.35, 0.95].map((y) => (
          <mesh key={y} position={[-1.06, y, 0.042]}>
            <cylinderGeometry args={[0.114, 0.114, 0.036, 16]} />
            <meshStandardMaterial color={spec.accent} roughness={0.32} metalness={0.82} />
          </mesh>
        ))}
        {/* Cover Brass Foil Border */}
        {[-0.96, 0.94].map((x) => (
          <mesh key={x} position={[x, 0, 0.158]}>
            <boxGeometry args={[0.014, 2.46, 0.008]} />
            <meshStandardMaterial color={spec.accent} roughness={0.34} metalness={0.78} />
          </mesh>
        ))}
        {[-1.23, 1.23].map((y) => (
          <mesh key={y} position={[0, y, 0.158]}>
            <boxGeometry args={[1.9, 0.014, 0.008]} />
            <meshStandardMaterial color={spec.accent} roughness={0.34} metalness={0.78} />
          </mesh>
        ))}
        {/* Central Embossed Medallion */}
        <mesh position={[0, 0.12, 0.162]}>
          <torusGeometry args={[0.37, 0.011, 10, 48]} />
          <meshStandardMaterial color={spec.accent} roughness={0.28} metalness={0.84} />
        </mesh>
        <mesh position={[0, 0.12, 0.165]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.3, 0.3, 0.012]} />
          <meshStandardMaterial color={spec.color} roughness={0.48} metalness={0.24} />
        </mesh>
        <mesh position={[0, 0.12, 0.172]}>
          <octahedronGeometry args={[0.075, 0]} />
          <meshStandardMaterial color={spec.accent} roughness={0.24} metalness={0.88} />
        </mesh>
        {/* Silk Bookmark Ribbon */}
        <mesh position={[0.32, -1.48, 0.05]} rotation={[0, 0, -0.06]}>
          <boxGeometry args={[0.09, 0.42, 0.012]} />
          <meshStandardMaterial color={spec.ribbon} roughness={0.75} metalness={0.05} />
        </mesh>
      </group>
    </Float>
  );
}

function LibraryScene({ hoveredId, selectedId, onHover, onSelect, reducedMotion }) {
  return (
    <>
      <SceneEnvironment />
      <fog attach="fog" args={["#090d0d", 8.5, 18]} />
      <ambientLight intensity={0.42} />
      <directionalLight position={[-3.5, 5, 6]} intensity={2.6} color="#f5dec0" />
      <pointLight position={[4, 1.2, -1.8]} intensity={26} color="#7ab8a4" distance={13} />
      <pointLight position={[-4.2, -1.2, 1.4]} intensity={18} color="#d48754" distance={11} />
      <Sparkles count={24} scale={[5.4, 4.4, 3]} size={1.45} speed={0.14} opacity={0.38} color="#e0c794" />
      <ArmillaryRings reducedMotion={reducedMotion} />
      <FloatingMotes count={28} reducedMotion={reducedMotion} />
      <group position={[0, 0.06, 0]}>
        {HERO_VOLUMES.map((spec) => (
          <BookVolume
            key={spec.id}
            spec={spec}
            isHovered={hoveredId === spec.id}
            isSelected={selectedId === spec.id}
            onHover={onHover}
            onSelect={onSelect}
            reducedMotion={reducedMotion}
          />
        ))}
      </group>
    </>
  );
}

export default function BookScene({ onInspectVolume }) {
  const container = useRef(null);
  const reducedMotion = useRef(false);
  const [visible, setVisible] = useState(true);
  const [hoveredId, setHoveredId] = useState(null);
  const [selectedId, setSelectedId] = useState(HERO_VOLUMES[0].id);
  const isSoftwareGl = useMemo(() => detectSoftwareRenderer(), []);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => {
      reducedMotion.current = preference.matches;
    };
    updatePreference();
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (!container.current || !("IntersectionObserver" in window)) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "120px" },
    );
    observer.observe(container.current);
    return () => {
      observer.disconnect();
      document.body.style.cursor = "";
    };
  }, []);

  const activeVolume = HERO_VOLUMES.find((v) => v.id === (hoveredId || selectedId)) || HERO_VOLUMES[0];

  return (
    <div ref={container} className="book-scene-canvas">
      <Canvas
        aria-hidden="true"
        dpr={isSoftwareGl ? 1 : [1, 1.75]}
        frameloop={visible ? "always" : "never"}
        camera={{ position: [0, 0, 6.4], fov: 34 }}
        gl={{ alpha: true, antialias: !isSoftwareGl, powerPreference: "high-performance" }}
      >
        <LibraryScene
          hoveredId={hoveredId}
          selectedId={selectedId}
          onHover={setHoveredId}
          onSelect={(id) => {
            setSelectedId(id);
            if (onInspectVolume) onInspectVolume(id);
          }}
          reducedMotion={reducedMotion}
        />
      </Canvas>
      <div className="hero-volume-hud">
        <div className="hero-volume-dots" role="tablist" aria-label="Featured 3D volumes">
          {HERO_VOLUMES.map((vol, idx) => (
            <button
              key={vol.id}
              type="button"
              className={`hero-vol-tab ${activeVolume.id === vol.id ? "is-active" : ""}`}
              onClick={() => setSelectedId(vol.id)}
              title={vol.title}
            >
              0{idx + 1}
            </button>
          ))}
        </div>
        <div className="hero-volume-copy">
          <strong>{activeVolume.title}</strong>
          <small>{activeVolume.subtitle}</small>
        </div>
        {onInspectVolume && (
          <button
            type="button"
            className="hero-volume-open"
            onClick={() => onInspectVolume(activeVolume.id)}
          >
            Inspect ↗
          </button>
        )}
      </div>
    </div>
  );
}
