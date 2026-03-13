import React, { useState, useEffect, useRef } from 'react';

const GRID_SIZE = 40;
const INITIAL_SNAKE = [{ x: 20, y: 20 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const INITIAL_SPEED = 100; // ms

type GameState = 'MENU' | 'PLAYING' | 'HISTORY' | 'GAME_OVER';
type HistoryRecord = { score: number; date: string };

const generateFood = (snake: {x: number, y: number}[]) => {
  let newFood;
  while (true) {
    newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
    const isOnSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    if (!isOnSnake) break;
  }
  return newFood;
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>('MENU');
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 10, y: 10 });
  const [score, setScore] = useState(0);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  
  const directionRef = useRef(direction);
  const lastProcessedDirectionRef = useRef(direction);
  const foodRef = useRef(food);
  const scoreRef = useRef(score);
  
  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  useEffect(() => {
    foodRef.current = food;
  }, [food]);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  // Load history on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('snakeHistory');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Failed to parse history', e);
      }
    }
    setFood(generateFood(INITIAL_SNAKE));
  }, []);

  // Save history when game over
  useEffect(() => {
    if (gameState === 'GAME_OVER') {
      const newRecord = { score: scoreRef.current, date: new Date().toLocaleString() };
      setHistory(prev => {
        const updated = [newRecord, ...prev].slice(0, 20);
        localStorage.setItem('snakeHistory', JSON.stringify(updated));
        return updated;
      });
    }
  }, [gameState]);

  const startGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    lastProcessedDirectionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setFood(generateFood(INITIAL_SNAKE));
    setGameState('PLAYING');
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
      }
      
      if (gameState !== 'PLAYING') return;
      
      const lastDir = lastProcessedDirectionRef.current;
      
      switch (e.key) {
        case 'ArrowUp':
          if (lastDir.y !== 1) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
          if (lastDir.y !== -1) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
          if (lastDir.x !== 1) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
          if (lastDir.x !== -1) setDirection({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState]);

  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        const head = prevSnake[0];
        const currentDir = directionRef.current;
        lastProcessedDirectionRef.current = currentDir;
        
        const newHead = {
          x: head.x + currentDir.x,
          y: head.y + currentDir.y,
        };

        // Check wall collision
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setGameState('GAME_OVER');
          return prevSnake;
        }

        // Check self collision
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameState('GAME_OVER');
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check food collision
        if (newHead.x === foodRef.current.x && newHead.y === foodRef.current.y) {
          setScore(s => s + 10);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const intervalId = setInterval(moveSnake, INITIAL_SPEED);
    return () => clearInterval(intervalId);
  }, [gameState]);

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center font-sans text-zinc-100">
      <div className="mb-6 text-center">
        <h1 className="text-4xl font-bold mb-2 text-emerald-400">贪吃蛇 (Snake)</h1>
        <p className="text-xl">分数 (Score): <span className="font-mono font-bold text-emerald-400">{score}</span></p>
      </div>

      <div className="relative bg-zinc-900 border-2 border-zinc-800 rounded-lg shadow-2xl overflow-hidden" 
           style={{ width: 400, height: 400 }}>
        {/* Grid cells */}
        {Array.from({ length: GRID_SIZE }).map((_, y) => (
          <div key={y} className="flex">
            {Array.from({ length: GRID_SIZE }).map((_, x) => {
              const isSnake = snake.some(segment => segment.x === x && segment.y === y);
              const isHead = snake[0].x === x && snake[0].y === y;
              const isFood = food.x === x && food.y === y;
              
              return (
                <div
                  key={`${x}-${y}`}
                  style={{ width: 10, height: 10 }}
                  className={`
                    ${isHead ? 'bg-emerald-400' : isSnake ? 'bg-emerald-500' : ''}
                    ${isFood ? 'bg-rose-500 rounded-sm' : ''}
                  `}
                />
              );
            })}
          </div>
        ))}

        {/* Menu Overlay */}
        {gameState === 'MENU' && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center z-20">
            <h2 className="text-2xl font-bold text-emerald-400 mb-8">欢迎游玩贪吃蛇（Snake）游戏</h2>
            <div className="flex flex-col gap-4 w-48">
              <button
                onClick={startGame}
                className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold rounded-full transition-colors text-lg cursor-pointer"
              >
                开始游戏
              </button>
              <button
                onClick={() => setGameState('HISTORY')}
                className="px-6 py-3 bg-zinc-700 hover:bg-zinc-600 text-zinc-100 font-bold rounded-full transition-colors text-lg cursor-pointer"
              >
                历史记录
              </button>
            </div>
          </div>
        )}

        {/* History Overlay */}
        {gameState === 'HISTORY' && (
          <div className="absolute inset-0 bg-black/90 backdrop-blur-md flex flex-col items-center p-6 z-20">
            <h2 className="text-2xl font-bold text-emerald-400 mb-4">历史记录 (最近20次)</h2>
            <div className="flex-1 w-full overflow-y-auto pr-2">
              {history.length === 0 ? (
                <p className="text-zinc-400 text-center mt-10">暂无记录</p>
              ) : (
                <ul className="space-y-2">
                  {history.map((record, idx) => (
                    <li key={idx} className="flex justify-between items-center bg-zinc-800/50 p-3 rounded">
                      <span className="text-zinc-400 text-xs">{record.date}</span>
                      <span className="font-mono font-bold text-emerald-400">{record.score} 分</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <button
              onClick={() => setGameState('MENU')}
              className="mt-4 px-8 py-2 bg-zinc-700 hover:bg-zinc-600 text-zinc-100 font-bold rounded-full transition-colors cursor-pointer"
            >
              返回
            </button>
          </div>
        )}

        {/* Game Over Overlay */}
        {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center z-10">
            <h2 className="text-4xl font-bold text-rose-500 mb-2">Game Over!</h2>
            <p className="text-xl mb-8">最终得分: <span className="font-mono font-bold text-emerald-400">{score}</span></p>
            <div className="flex flex-col gap-4 w-48">
              <button
                onClick={startGame}
                className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold rounded-full transition-colors text-lg cursor-pointer"
              >
                重新开始
              </button>
              <button
                onClick={() => setGameState('MENU')}
                className="px-6 py-3 bg-zinc-700 hover:bg-zinc-600 text-zinc-100 font-bold rounded-full transition-colors text-lg cursor-pointer"
              >
                返回主菜单
              </button>
            </div>
          </div>
        )}
      </div>
      
      <div className="mt-8 text-zinc-500 text-sm flex gap-4">
        <span><kbd className="bg-zinc-800 px-2 py-1 rounded">↑</kbd> <kbd className="bg-zinc-800 px-2 py-1 rounded">↓</kbd> <kbd className="bg-zinc-800 px-2 py-1 rounded">←</kbd> <kbd className="bg-zinc-800 px-2 py-1 rounded">→</kbd> 控制方向</span>
      </div>
    </div>
  );
}
