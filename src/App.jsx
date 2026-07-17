import { useEffect, useRef, useState } from "react";
import kmusPj from "./assets/kmus_pj.png";
import kmusShotj from "./assets/kmus_shotj.png";
import enemy1 from "./assets/enemy1.png";

const App = () => {
  const [pos, setPos] = useState({
    x: 200,
    y: window.innerHeight - 100,
  });
  const [bullets, setBullets] = useState([]);
  const [isShooting, setIsShooting] = useState(false);
  const [enemyX, setEnemyX] = useState(-50);

  const posRef = useRef(pos);
  const keysRef = useRef({
    ArrowLeft: false,
    ArrowRight: false,
    " ": false,
  });
  const lastShotRef = useRef(0);

  useEffect(() => {
    posRef.current = pos;
  }, [pos]);

  useEffect(() => {
    const handleResize = () => {
      setPos((prev) => ({ ...prev, y: window.innerHeight - 40 }));
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const step = 10;
  const bulletSpeed = 12;
  const shootCooldown = 120;

  const fireBullet = () => {
    const { x, y } = posRef.current;
    setBullets((prev) => [
      ...prev,
      {
        x: x + 40,
        y: y + 8,
      },
    ]);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (["ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      keysRef.current[e.key] = true;

      if (e.key === " ") {
        setIsShooting(true);
        fireBullet();
        lastShotRef.current = performance.now();
      }
    };

    const handleKeyUp = (e) => {
      keysRef.current[e.key] = false;

      if (e.key === " ") {
        setIsShooting(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setPos((prev) => {
        let nextX = prev.x;

        if (keysRef.current.ArrowLeft) nextX -= step;
        if (keysRef.current.ArrowRight) nextX += step;

        return { ...prev, x: nextX };
      });

      const now = performance.now();
      if (keysRef.current[" "] && now - lastShotRef.current >= shootCooldown) {
        fireBullet();
        lastShotRef.current = now;
      }

      setEnemyX((prev) => {
        const next = prev + 0.8;
        if (next > window.innerWidth + 60) {
          return -80;
        }
        return next;
      });

      setBullets((prev) =>
        prev
          .map((bullet) => ({ ...bullet, y: bullet.y - bulletSpeed }))
          .filter((bullet) => bullet.y > -10)
      );
    }, 16);

    return () => clearInterval(interval);
  }, []);

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        backgroundColor: "#508EA1",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <img
        src={enemy1}
        alt="enemigo"
        style={{
          width: "80px",
          height: "80px",
          position: "absolute",
          left: enemyX,
          top: 30,
          objectFit: "contain",
          pointerEvents: "none",
        }}
      />

      <img
        src={isShooting ? kmusShotj : kmusPj}
        alt="personaje"
        style={{
          width: "80px",
          height: "80px",
          position: "absolute",
          left: pos.x,
          top: pos.y,
          objectFit: "contain",
          pointerEvents: "none",
        }}
      />

      {bullets.map((bullet, index) => (
        <div
          key={`${bullet.x}-${bullet.y}-${index}`}
          style={{
            width: "5px",
            height: "5px",
            backgroundColor: "yellow",
            position: "absolute",
            left: bullet.x,
            top: bullet.y,
            borderRadius: "5%",
          }}
        />
      ))}
    </div>
  );
};

export default App;
