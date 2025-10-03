import { motion } from "framer-motion";

interface AnimatedOrbProps {
  isActive: boolean;
  size?: number;
  audioLevel?: number;
}

export const AnimatedOrb = ({ isActive, size = 200, audioLevel = 0 }: AnimatedOrbProps) => {
  // Scale the orb based on audio level
  const scaleMultiplier = isActive ? 1 + (audioLevel * 0.3) : 1;
  return (
    <div className="relative flex items-center justify-center">
      {/* Outer glow ring for active state */}
      <motion.div
        className="absolute rounded-full"
        style={{
          background: "hsl(var(--orb-gradient-start) / 0.2)",
          filter: "blur(30px)",
        }}
        animate={{
          width: isActive ? size * (1.8 + audioLevel * 0.4) : size * 1.2,
          height: isActive ? size * (1.8 + audioLevel * 0.4) : size * 1.2,
          opacity: isActive ? 0.6 + audioLevel * 0.2 : 0.3,
        }}
        transition={{
          duration: 0.15,
          ease: "easeOut",
        }}
      />
      
      {/* Main orb */}
      <motion.div
        className="relative z-10 rounded-full shadow-2xl"
        style={{
          width: size,
          height: size,
          background: "var(--gradient-orb)",
          boxShadow: "0 20px 60px hsl(var(--orb-gradient-start) / 0.3)",
        }}
        animate={{
          scale: scaleMultiplier,
        }}
        transition={{
          duration: 0.15,
          ease: "easeOut",
        }}
      >
        {/* Inner highlight */}
        <div
          className="absolute inset-4 rounded-full opacity-40"
          style={{
            background: "linear-gradient(135deg, rgba(255,255,255,0.3) 0%, transparent 70%)",
          }}
        />
        
        {/* Pulse rings when speaking */}
        {isActive && (
          <>
            <motion.div
              className="absolute inset-0 rounded-full border-2"
              style={{
                borderColor: "hsl(var(--primary-foreground) / 0.3)",
              }}
              animate={{
                scale: [1, 1.5, 2],
                opacity: [0.8, 0.2, 0],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeOut",
              }}
            />
            <motion.div
              className="absolute inset-0 rounded-full border-2"
              style={{
                borderColor: "hsl(var(--primary-foreground) / 0.2)",
              }}
              animate={{
                scale: [1, 1.3, 1.8],
                opacity: [0.6, 0.1, 0],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeOut",
                delay: 0.5,
              }}
            />
          </>
        )}
      </motion.div>
    </div>
  );
};