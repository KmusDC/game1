import { useEffect, useRef, useState } from "react";
import kmusPj from "./assets/kmus_pj.png";
import kmusShotj from "./assets/kmus_shotj.png";
import enemy1 from "./assets/enemy1.png";
import enemy2 from "./assets/enemy2.png";
import disparo1 from "./assets/disparo1.mp3";
import disparo2 from "./assets/disparo2.mp3";
import grito1 from "./assets/maricoNo.ogg";
import fondo from "./assets/fondo.jpg";

const App = () => {
  const [pos, setPos] = useState({
    x: 200,
    y: window.innerHeight - 100,
  });
  const [bullets, setBullets] = useState([]);
  const [enemyBullets, setEnemyBullets] = useState([]);
  const [isShooting, setIsShooting] = useState(false);
  const [enemyX, setEnemyX] = useState(-50);
  const [enemyHit, setEnemyHit] = useState(false);
  const [enemyHealth, setEnemyHealth] = useState(100);
  const [playerHealth, setPlayerHealth] = useState(100);
  const [isGameFinished, setIsGameFinished] = useState(false);
  const [gameResult, setGameResult] = useState("");

  const posRef = useRef(pos);
  const enemyXRef = useRef(enemyX);
  const hitTimeoutRef = useRef(null);
  const shotSoundRef = useRef(new Audio(disparo1));
  const enemyShotSoundRef = useRef(new Audio(disparo2));
  const hitSoundRef = useRef(new Audio(grito1));
  const keysRef = useRef({
    ArrowLeft: false,
    ArrowRight: false,
    " ": false,
  });
  const playerShotRef = useRef(0);
  const enemyShotRef = useRef(0);

  useEffect(() => {
    posRef.current = pos;
  }, [pos]);

  useEffect(() => {
    enemyXRef.current = enemyX;
  }, [enemyX]);

  useEffect(() => {
    const handleResize = () => {
      const maxX = Math.max(0, window.innerWidth - 80);

      setPos((prev) => ({
        ...prev,
        x: Math.min(Math.max(prev.x, 0), maxX),
        y: window.innerHeight - 40,
      }));
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const step = 10;
  const bulletSpeed = 12;
  const enemyShotCooldown = 2000;

  const fireBullet = () => {
    const { x, y } = posRef.current;
    setBullets((prev) => [
      ...prev,
      {
        x: x + 40,
        y: y + 8,
      },
    ]);

    shotSoundRef.current.currentTime = 0;
    shotSoundRef.current.play().catch(() => {});
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (isGameFinished) return;

      if (["ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      keysRef.current[e.key] = true;

      if (e.key === " ") {
        if (e.repeat) return;

        setIsShooting(true);
        fireBullet();
        playerShotRef.current = performance.now();
      }
    };

    const handleKeyUp = (e) => {
      if (isGameFinished) return;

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
      if (isGameFinished) {
        return;
      }

      setPos((prev) => {
        let nextX = prev.x;

        if (keysRef.current.ArrowLeft) nextX -= step;
        if (keysRef.current.ArrowRight) nextX += step;

        const maxX = Math.max(0, window.innerWidth - 80);
        nextX = Math.min(Math.max(nextX, 0), maxX);

        return { ...prev, x: nextX };
      });

      const now = performance.now();

      if (now - enemyShotRef.current >= enemyShotCooldown) {
        setEnemyBullets((prev) => [
          ...prev,
          {
            x: enemyXRef.current + 40,
            y: 110 + 90,
          },
        ]);
        enemyShotSoundRef.current.currentTime = 0;
        enemyShotSoundRef.current.play().catch(() => {});
        enemyShotRef.current = now;
      }

      setEnemyX((prev) => {
        const next = prev + 0.8;
        const bounded = next > window.innerWidth + 60 ? -80 : next;
        enemyXRef.current = bounded;
        return bounded;
      });

      setBullets((prev) => {
        const movedBullets = prev
          .map((bullet) => ({ ...bullet, y: bullet.y - bulletSpeed }))
          .filter((bullet) => bullet.y > -10);

        const enemyLeft = enemyXRef.current;
        const enemyTop = 110;
        const enemyWidth = 90;
        const enemyHeight = 90;

        const bulletsAfterCollision = movedBullets.filter((bullet) => {
          const bulletLeft = bullet.x;
          const bulletRight = bullet.x + 5;
          const bulletTop = bullet.y;
          const bulletBottom = bullet.y + 5;

          const hitsEnemy =
            bulletRight >= enemyLeft &&
            bulletLeft <= enemyLeft + enemyWidth &&
            bulletBottom >= enemyTop &&
            bulletTop <= enemyTop + enemyHeight;

          return !hitsEnemy;
        });

        if (bulletsAfterCollision.length !== movedBullets.length) {
          setEnemyHit(true);
          setEnemyHealth((prev) => {
            const next = Math.max(prev - 2, 0);

            if (next === 0) {
              setIsGameFinished(true);
              setGameResult("Nivel completado");
            }

            return next;
          });
          hitSoundRef.current.currentTime = 0;
          hitSoundRef.current.play().catch(() => {});

          if (hitTimeoutRef.current) {
            clearTimeout(hitTimeoutRef.current);
          }

          hitTimeoutRef.current = setTimeout(() => {
            setEnemyHit(false);
          }, 500);
        }

        return bulletsAfterCollision;
      });

      setEnemyBullets((prev) => {
        const movedEnemyBullets = prev
          .map((bullet) => ({ ...bullet, y: bullet.y + bulletSpeed }))
          .filter((bullet) => bullet.y < window.innerHeight + 10);

        const playerLeft = posRef.current.x;
        const playerTop = posRef.current.y;
        const playerWidth = 80;
        const playerHeight = 80;

        const remainingEnemyBullets = movedEnemyBullets.filter((bullet) => {
          const bulletLeft = bullet.x;
          const bulletRight = bullet.x + 5;
          const bulletTop = bullet.y;
          const bulletBottom = bullet.y + 5;

          const hitsPlayer =
            bulletRight >= playerLeft &&
            bulletLeft <= playerLeft + playerWidth &&
            bulletBottom >= playerTop &&
            bulletTop <= playerTop + playerHeight;

          return !hitsPlayer;
        });

        if (remainingEnemyBullets.length !== movedEnemyBullets.length) {
          setPlayerHealth((prev) => {
            const next = Math.max(prev - 2, 0);

            if (next === 0) {
              setIsGameFinished(true);
              setGameResult("Game Over!");
            }

            return next;
          });
        }

        return remainingEnemyBullets;
      });
    }, 16);

    return () => clearInterval(interval);
  }, [isGameFinished]);

  useEffect(() => {
    return () => {
      if (hitTimeoutRef.current) {
        clearTimeout(hitTimeoutRef.current);
      }

      shotSoundRef.current.pause();
      enemyShotSoundRef.current.pause();
      hitSoundRef.current.pause();
    };
  }, []);

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        position: "relative",
        overflow: "hidden",
        backgroundImage: `url(${fondo})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      {!isGameFinished && (
        <div
          style={{
            position: "absolute",
            top: 10,
            left: 10,
            zIndex: 3,
            display: "flex",
            gap: "12px",
          }}
        >
        <div
          style={{
            background: "rgba(0, 0, 0, 0.45)",
            padding: "10px 12px",
            borderRadius: "10px",
            color: "white",
            fontWeight: "bold",
            minWidth: "250px",
          }}
        >
          <div style={{ marginBottom: 6 }}>Pedroyo</div>
          <div
            style={{
              width: "150px",
              height: "12px",
              background: "#333",
              borderRadius: "999px",
              overflow: "hidden",
              font: "12px Arial, sans-serif",
            }}
          >
            <div
              style={{
                width: `${enemyHealth}%`,
                height: "100%",
                background: enemyHealth > 30 ? "#2ecc71" : "#ff3b30",
                transition: "width 0.2s ease",
              }}
            />
          </div>
          <div style={{ marginTop: 4, fontSize: "25px" }}>{enemyHealth}%</div>
        </div>

        <div
          style={{
            background: "rgba(0, 0, 0, 0.45)",
            padding: "10px 12px",
            borderRadius: "10px",
            color: "white",
            fontWeight: "bold",
            minWidth: "250px",
          }}
        >
          <div style={{ marginBottom: 6 }}>Kmus</div>
          <div
            style={{
              width: "150px",
              height: "12px",
              background: "#333",
              borderRadius: "999px",
              overflow: "hidden",
              font: "12px Arial, sans-serif",
            }}
          >
            <div
              style={{
                width: `${playerHealth}%`,
                height: "100%",
                background: playerHealth > 30 ? "#2ecc71" : "#ff3b30",
                transition: "width 0.2s ease",
              }}
            />
          </div>
          <div style={{ marginTop: 4, fontSize: "25px" }}>{playerHealth}%</div>
        </div>
        </div>
      )}

      {isGameFinished && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "42px",
            fontWeight: "bold",
            color: "#fff",
            textShadow: "2px 2px 8px rgba(0,0,0,0.8)",
            zIndex: 4,
            background: "rgba(0, 0, 0, 0.25)",
          }}
        >
          {gameResult}
        </div>
      )}
      {!isGameFinished && (
        <img
          src={enemyHit ? enemy2 : enemy1}
          alt="enemigo"
          style={{
            width: "90px",
            height: " 90px",
            position: "absolute",
            left: enemyX,
            top: 110,
            objectFit: "contain",
            pointerEvents: "none",
          }}
        />
      )}

      {!isGameFinished && (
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
      )}

      {!isGameFinished && bullets.map((bullet, index) => (
        <div
          key={`player-${bullet.x}-${bullet.y}-${index}`}
          style={{
            width: "20px",
            height: "20px",
            backgroundColor: "yellow",
            position: "absolute",
            left: bullet.x - 10,
            top: bullet.y,
            borderRadius: "50%",
          }}
        />
      ))}

      {!isGameFinished && enemyBullets.map((bullet, index) => (
        <div
          key={`enemy-${bullet.x}-${bullet.y}-${index}`}
          style={{
            width: "20px",
            height: "20px",
            backgroundColor: "red",
            position: "absolute",
            left: bullet.x,
            top: bullet.y,
            borderRadius: "50%",
          }}
        />
      ))}
    </div>
  );
};

export default App;
