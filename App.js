import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Dimensions,
  Animated,
  BackHandler,
  SafeAreaView,
} from 'react-native';

const { width, height } = Dimensions.get('window');

const BALLOON_TYPES = {
  GREEN: { color: '#4CAF50', clicks: 1, name: 'Verde' },
  RED: { color: '#F44336', clicks: 2, name: 'Vermelho' },
  YELLOW: { color: '#FFEB3B', clicks: 3, name: 'Amarelo' },
};

const BALLOON_KEYS = Object.keys(BALLOON_TYPES);
const GAME_TIME = 3000;
const INITIAL_LIVES = 3;

export default function App() {
  const [screen, setScreen] = useState('start');
  const [lives, setLives] = useState(INITIAL_LIVES);
  const [balloons, setBalloons] = useState([]);
  const [difficultyMultiplier, setDifficultyMultiplier] = useState(1);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [difficulty, setDifficulty] = useState('normal');

  const timeBarWidth = useRef(new Animated.Value(width - 40)).current;
  const timeBarAnimation = useRef(null);
  const gameActive = useRef(false);
  const timersRef = useRef([]);
  const scoreRef = useRef(0);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  const getGameTime = useCallback(() => {
    switch (difficulty) {
      case 'easy':
        return GAME_TIME * 1.5;
      case 'hard':
        return GAME_TIME * 0.7;
      default:
        return GAME_TIME;
    }
  }, [difficulty]);

  const generateRandomPosition = () => {
    const balloonSize = 80;
    const margin = 50;
    const maxX = width - balloonSize - margin;
    const maxY = height - balloonSize - 250;

    const x = Math.max(margin, Math.random() * maxX);
    const y = Math.max(150, Math.random() * maxY);

    return { x, y };
  };

  const clearAllTimersAndAnimations = useCallback(() => {
    if (timeBarAnimation.current) {
      timeBarAnimation.current. stop();
      timeBarAnimation.current = null;
    }
    timersRef.current. forEach((timer) => clearTimeout(timer));
    timersRef. current = [];
    setBalloons([]);
  }, []);

  const getPointValue = useCallback(() => {
    const base = 10;
    switch (difficulty) {
      case 'easy':
        return base;
      case 'normal':
        return base * 1.5;
      case 'hard':
        return base * 2;
      default:
        return base;
    }
  }, [difficulty]);

  const endGame = useCallback(() => {
    gameActive.current = false;
    clearAllTimersAndAnimations();
    setHighScore((prevHigh) => Math.max(prevHigh, scoreRef.current));
    setScreen('gameOver');
  }, [clearAllTimersAndAnimations]);

  const generateNewBalloon = useCallback(() => {
    if (! gameActive.current) return;

    clearAllTimersAndAnimations();

    timeBarWidth.setValue(width - 40);
    timeBarAnimation.current = Animated.timing(timeBarWidth, {
      toValue: 0,
      duration: getGameTime(),
      useNativeDriver: false,
    });
    timeBarAnimation.current. start();

    const numBalloons = Math.max(
      1,
      Math.floor(difficultyMultiplier * (Math.random() * 2 + 1))
    );
    const newBalloons = [];
    const currentGameTime = getGameTime();

    for (let i = 0; i < numBalloons; i++) {
      const randomType =
        BALLOON_KEYS[Math.floor(Math.random() * BALLOON_KEYS.length)];
      const balloonType = BALLOON_TYPES[randomType];
      const position = generateRandomPosition();

      const balloonId = Date.now() + i;

      const scale = new Animated. Value(0);
      const opacity = new Animated. Value(1);

      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
      }).start();

      newBalloons.push({
        id: balloonId,
        type: balloonType,
        position: position,
        clicksRemaining: balloonType.clicks,
        scaleAnim: scale,
        opacityAnim: opacity,
      });
    }

    setBalloons(newBalloons);

    const roundTimer = setTimeout(() => {
      if (! gameActive.current) return;

      setLives((prevLives) => {
        const newLives = prevLives - 1;
        if (newLives <= 0) {
          setTimeout(() => endGame(), 0);
        } else {
          setTimeout(() => generateNewBalloon(), 500);
        }
        return newLives;
      });
    }, currentGameTime);

    timersRef.current.push(roundTimer);
  }, [
    clearAllTimersAndAnimations,
    difficultyMultiplier,
    endGame,
    getGameTime,
    timeBarWidth,
  ]);

  const handleBalloonClick = useCallback(
    (balloonId) => {
      if (!gameActive.current) return;

      setBalloons((prevBalloons) => {
        const balloonIndex = prevBalloons.findIndex((b) => b.id === balloonId);
        if (balloonIndex === -1) return prevBalloons;

        const balloon = prevBalloons[balloonIndex];
        const newClicks = balloon.clicksRemaining - 1;

        if (newClicks <= 0) {
          setScore((prevScore) => prevScore + getPointValue());

          Animated.sequence([
            Animated.timing(balloon.scaleAnim, {
              toValue: 1.3,
              duration: 100,
              useNativeDriver: true,
            }),
            Animated.timing(balloon. opacityAnim, {
              toValue: 0,
              duration: 200,
              useNativeDriver: true,
            }),
          ]).start();

          const updatedBalloons = prevBalloons.filter(
            (b) => b.id !== balloonId
          );

          if (updatedBalloons. length === 0 && gameActive.current) {
            timersRef.current. forEach((timer) => clearTimeout(timer));
            timersRef. current = [];

            setTimeout(() => {
              if (gameActive.current) {
                generateNewBalloon();
              }
            }, 300);
          }

          return updatedBalloons;
        } else {
          Animated.sequence([
            Animated.timing(balloon.scaleAnim, {
              toValue: 0.8,
              duration: 100,
              useNativeDriver: true,
            }),
            Animated. timing(balloon.scaleAnim, {
              toValue: 1,
              duration: 100,
              useNativeDriver: true,
            }),
          ]).start();

          const updatedBalloons = [... prevBalloons];
          updatedBalloons[balloonIndex] = {
            ...balloon,
            clicksRemaining: newClicks,
          };
          return updatedBalloons;
        }
      });
    },
    [generateNewBalloon, getPointValue]
  );

  const startGame = useCallback(
    (diff = 'normal') => {
      setDifficulty(diff);
      setLives(INITIAL_LIVES);
      setScore(0);
      scoreRef.current = 0;
      setBalloons([]);
      setScreen('playing');
      gameActive.current = true;

      let multiplier = 1;
      if (diff === 'easy') multiplier = 0.5;
      if (diff === 'hard') multiplier = 2;
      setDifficultyMultiplier(multiplier);

      setTimeout(() => {
        if (gameActive.current) {
          generateNewBalloon();
        }
      }, 100);
    },
    [generateNewBalloon]
  );

  const restartGame = useCallback(() => {
    clearAllTimersAndAnimations();
    setLives(INITIAL_LIVES);
    setScore(0);
    scoreRef. current = 0;
    setScreen('playing');
    gameActive.current = true;
    setTimeout(() => {
      if (gameActive. current) {
        generateNewBalloon();
      }
    }, 100);
  }, [clearAllTimersAndAnimations, generateNewBalloon]);

  const pauseGame = useCallback(() => {
    if (screen === 'playing') {
      gameActive.current = false;
      clearAllTimersAndAnimations();
      setScreen('pause');
    }
  }, [screen, clearAllTimersAndAnimations]);

  const resumeGame = useCallback(() => {
    if (screen === 'pause') {
      gameActive.current = true;
      setScreen('playing');
      generateNewBalloon();
    }
  }, [screen, generateNewBalloon]);

  useEffect(() => {
    const backAction = () => {
      if (screen === 'playing') {
        pauseGame();
        return true;
      } else if (screen === 'pause' || screen === 'gameOver') {
        setScreen('start');
        return true;
      }
      return false;
    };

    const backHandler = BackHandler. addEventListener(
      'hardwareBackPress',
      backAction
    );
    return () => backHandler.remove();
  }, [screen, pauseGame]);

  useEffect(() => {
    return () => {
      gameActive.current = false;
      clearAllTimersAndAnimations();
    };
  }, [clearAllTimersAndAnimations]);

  const renderHearts = () => {
    const hearts = [];
    for (let i = 0; i < INITIAL_LIVES; i++) {
      hearts.push(
        <Text key={i} style={[styles.heart, { opacity: i < lives ? 1 : 0.3 }]}>
          ❤️
        </Text>
      );
    }
    return hearts;
  };

  if (screen === 'start') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.startContainer}>
          <Text style={styles.startTitle}>🎈 Balões Explosivos 🎈</Text>
          <Text style={styles.startSubtitle}>
            Toque rápido antes que o tempo acabe!
          </Text>

          <View style={styles.difficultyContainer}>
            <Text style={styles.difficultyTitle}>Escolha a dificuldade:</Text>
            <TouchableOpacity
              style={[styles.difficultyButton, { backgroundColor: '#4CAF50' }]}
              onPress={() => startGame('easy')}>
              <Text style={styles.difficultyButtonText}>Fácil</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.difficultyButton, { backgroundColor: '#FF9800' }]}
              onPress={() => startGame('normal')}>
              <Text style={styles. difficultyButtonText}>Normal</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles. difficultyButton, { backgroundColor: '#F44336' }]}
              onPress={() => startGame('hard')}>
              <Text style={styles. difficultyButtonText}>Difícil</Text>
            </TouchableOpacity>
          </View>

          {highScore > 0 && (
            <Text style={styles.highScoreText}>🏆 Recorde: {highScore}</Text>
          )}
          <Text style={styles.instructionSubText}>
            Verde: 1 • Vermelho: 2 • Amarelo: 3 toques
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (screen === 'pause') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.startTitle}>⏸️ Pausado</Text>
          <TouchableOpacity
            style={styles.difficultyButton}
            onPress={resumeGame}>
            <Text style={styles.difficultyButtonText}>Continuar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.difficultyButton, { backgroundColor: '#2196F3' }]}
            onPress={() => setScreen('start')}>
            <Text style={styles. difficultyButtonText}>Menu</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (screen === 'gameOver') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.startTitle}>💥 Game Over!</Text>
          <Text style={styles.highScoreText}>Pontuação: {score}</Text>
          {score >= highScore && score > 0 && (
            <Text style={styles.newRecordText}>🎉 Novo Recorde! </Text>
          )}
          <TouchableOpacity
            style={styles.difficultyButton}
            onPress={restartGame}>
            <Text style={styles.difficultyButtonText}>Reiniciar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.difficultyButton, { backgroundColor: '#2196F3' }]}
            onPress={() => setScreen('start')}>
            <Text style={styles.difficultyButtonText}>Menu</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.livesContainer}>
          <Text style={styles.livesLabel}>Vidas:</Text>
          <View style={styles.heartsContainer}>{renderHearts()}</View>
        </View>
        <TouchableOpacity style={styles.pauseButton} onPress={pauseGame}>
          <Text style={styles.pauseButtonText}>❚❚</Text>
        </TouchableOpacity>
        <View style={styles.scoreContainer}>
          <Text style={styles. scoreText}>Pontos: {score}</Text>
        </View>
      </View>

      <View style={styles.timeBarContainer}>
        <Animated.View style={[styles.timeBar, { width: timeBarWidth }]} />
      </View>

      <View style={styles.gameArea}>
        {balloons.map((balloon) => (
          <Animated.View
            key={balloon.id}
            style={[
              styles. balloonContainer,
              {
                left: balloon.position.x,
                top: balloon.position.y,
                transform: [{ scale: balloon.scaleAnim }],
                opacity: balloon.opacityAnim,
              },
            ]}>
            <TouchableOpacity
              style={[styles.balloon, { backgroundColor: balloon.type. color }]}
              onPress={() => handleBalloonClick(balloon.id)}
              activeOpacity={0.8}>
              <Text style={styles.balloonText}>{balloon.clicksRemaining}</Text>
            </TouchableOpacity>
          </Animated. View>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#87CEEB' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  startContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  startTitle: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  startSubtitle: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    marginVertical: 10,
  },
  difficultyContainer: { marginVertical: 20 },
  difficultyTitle: {
    fontSize: 18,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 10,
  },
  difficultyButton: {
    backgroundColor: '#4CAF50',
    padding: 12,
    margin: 5,
    borderRadius: 20,
    width: 180,
    alignItems: 'center',
  },
  difficultyButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  highScoreText: {
    color: 'white',
    fontSize: 18,
    marginTop: 10,
    fontWeight: 'bold',
  },
  newRecordText: {
    color: '#FFD700',
    fontSize: 20,
    marginTop: 5,
    fontWeight: 'bold',
  },
  instructionSubText: { color: 'white', fontSize: 14, marginTop: 10 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 15,
    backgroundColor: '#2196F3',
  },
  livesContainer: { flexDirection: 'row', alignItems: 'center' },
  heartsContainer: { flexDirection: 'row' },
  heart: { fontSize: 20, marginHorizontal: 2 },
  livesLabel: { color: '#fff', fontWeight: 'bold', marginRight: 5 },
  pauseButton: {
    padding: 5,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 5,
  },
  pauseButtonText: { color: 'white', fontWeight: 'bold' },
  scoreContainer: {},
  scoreText: { color: '#fff', fontWeight: 'bold' },
  timeBarContainer: {
    height: 8,
    backgroundColor: '#E0E0E0',
    margin: 20,
    borderRadius: 4,
  },
  timeBar: { height: '100%', backgroundColor: '#4CAF50', borderRadius: 4 },
  gameArea: { flex: 1 },
  balloonContainer: { position: 'absolute' },
  balloon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  balloonText: { color: 'white', fontSize: 24, fontWeight: 'bold' },
});