import { useState, useEffect, useRef } from 'react';
import { Clock, Play, Pause, RotateCcw, Target, TrendingUp, Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

type TimerMode = 'stopwatch' | 'pomodoro' | 'deep';

const MODE_SECONDS: Record<TimerMode, number> = {
  stopwatch: 0,
  pomodoro: 25 * 60,
  deep: 50 * 60,
};

export default function FocusTime() {
  const { user } = useAuth();
  const storageKey = `studyhive_focus_${user?.id || 'guest'}`;

  const [mode, setMode] = useState<TimerMode>('stopwatch');
  const [time, setTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [sessions, setSessions] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((n): n is number => typeof n === 'number' && n > 0);
        }
      }
    } catch {
      // Ignore corrupted localStorage
    }
    return [];
  });
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(sessions));
    } catch {
      // Ignore storage quota errors
    }
  }, [sessions, storageKey]);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTime((prevTime) => {
          if (mode === 'stopwatch') {
            return prevTime + 1;
          }
          if (prevTime <= 1) {
            setIsRunning(false);
            setSessions((prev) => [...prev, MODE_SECONDS[mode]]);
            return 0;
          }
          return prevTime - 1;
        });
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, mode]);

  const handleModeChange = (nextMode: TimerMode) => {
    setIsRunning(false);
    setMode(nextMode);
    setTime(MODE_SECONDS[nextMode]);
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartPause = () => {
    if (mode !== 'stopwatch' && time === 0) {
      setTime(MODE_SECONDS[mode]);
    }
    setIsRunning(!isRunning);
  };

  const handleReset = () => {
    const elapsed = mode === 'stopwatch' ? time : MODE_SECONDS[mode] - time;
    if (elapsed > 0) {
      setSessions([...sessions, elapsed]);
    }
    setIsRunning(false);
    setTime(MODE_SECONDS[mode]);
  };

  const totalStudyTime = sessions.reduce((acc, session) => acc + session, 0);
  const averageSession = sessions.length > 0 ? Math.floor(totalStudyTime / sessions.length) : 0;

  return (
    <div className="space-y-8">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-yellow-400 border-4 border-black">
          <Clock className="w-10 h-10 text-black" />
        </div>
        <h1 className="text-4xl font-bold text-black">Focus Time</h1>
        <p className="text-lg text-gray-700">Track your study sessions and stay focused</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Timer */}
        <div className="lg:col-span-2">
          <div className="bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-2xl border-4 border-black p-8 md:p-12 shadow-xl">
            <div className="text-center space-y-8">
              <div className="flex flex-wrap justify-center gap-2">
                {([
                  { id: 'stopwatch', label: 'Stopwatch' },
                  { id: 'pomodoro', label: 'Pomodoro (25m)' },
                  { id: 'deep', label: 'Deep Focus (50m)' },
                ] as { id: TimerMode; label: string }[]).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleModeChange(m.id)}
                    className={`px-4 py-2 rounded-lg font-bold border-2 border-black transition-colors ${
                      mode === m.id
                        ? 'bg-black text-yellow-400'
                        : 'bg-white text-black hover:bg-yellow-100'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center justify-center w-28 h-28 rounded-full bg-white border-4 border-black">
                <Clock className="w-14 h-14 text-black" />
              </div>
              
              <div className="text-6xl md:text-8xl font-bold text-black font-mono">
                {formatTime(time)}
              </div>

              <div className="flex justify-center gap-4">
                <button
                  onClick={handleStartPause}
                  className={`flex items-center px-8 py-4 rounded-xl font-bold text-xl border-4 border-black transition-all hover:scale-105 ${
                    isRunning
                      ? 'bg-orange-500 text-white hover:bg-orange-600'
                      : 'bg-green-500 text-white hover:bg-green-600'
                  }`}
                >
                  {isRunning ? (
                    <>
                      <Pause className="w-6 h-6 mr-2" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-6 h-6 mr-2" />
                      Start
                    </>
                  )}
                </button>

                <button
                  onClick={handleReset}
                  disabled={mode === 'stopwatch' ? time === 0 : time === MODE_SECONDS[mode]}
                  className="flex items-center px-8 py-4 bg-black text-yellow-400 rounded-xl font-bold text-xl border-4 border-black hover:bg-gray-800 transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RotateCcw className="w-6 h-6 mr-2" />
                  Save & Reset
                </button>
              </div>

              {isRunning && (
                <div className="flex items-center justify-center gap-2 text-black text-lg animate-pulse">
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-ping" />
                  <span className="font-semibold">Focus Mode Active</span>
                </div>
              )}
            </div>
          </div>

          {/* Quick Tips */}
          <div className="mt-6 bg-white rounded-xl border-4 border-black p-6">
            <h3 className="text-xl font-bold text-black mb-4 flex items-center">
              <Target className="w-6 h-6 mr-2" />
              Focus Tips
            </h3>
            <ul className="space-y-2 text-gray-700">
              <li className="flex items-start">
                <span className="text-yellow-600 mr-2">•</span>
                <span>Take a 5-minute break every 25 minutes (Pomodoro Technique)</span>
              </li>
              <li className="flex items-start">
                <span className="text-yellow-600 mr-2">•</span>
                <span>Keep your phone away during focus sessions</span>
              </li>
              <li className="flex items-start">
                <span className="text-yellow-600 mr-2">•</span>
                <span>Stay hydrated and maintain good posture</span>
              </li>
              <li className="flex items-start">
                <span className="text-yellow-600 mr-2">•</span>
                <span>Set specific goals for each study session</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Stats Sidebar */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border-4 border-black p-6">
            <h3 className="text-xl font-bold text-black mb-4 flex items-center">
              <TrendingUp className="w-6 h-6 mr-2" />
              Today's Stats
            </h3>
            
            <div className="space-y-4">
              <div className="p-4 bg-green-50 rounded-lg border-2 border-green-400">
                <div className="text-sm text-gray-600 mb-1">Current Session</div>
                <div className="text-3xl font-bold text-black">{formatTime(time)}</div>
              </div>

              <div className="p-4 bg-blue-50 rounded-lg border-2 border-blue-400">
                <div className="text-sm text-gray-600 mb-1">Total Study Time</div>
                <div className="text-3xl font-bold text-black">{formatTime(totalStudyTime)}</div>
              </div>

              <div className="p-4 bg-purple-50 rounded-lg border-2 border-purple-400">
                <div className="text-sm text-gray-600 mb-1">Sessions Completed</div>
                <div className="text-3xl font-bold text-black">{sessions.length}</div>
              </div>

              <div className="p-4 bg-orange-50 rounded-lg border-2 border-orange-400">
                <div className="text-sm text-gray-600 mb-1">Average Session</div>
                <div className="text-3xl font-bold text-black">{formatTime(averageSession)}</div>
              </div>
            </div>
          </div>

          {/* Recent Sessions */}
          {sessions.length > 0 && (
            <div className="bg-white rounded-xl border-4 border-black p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-black">Recent Sessions</h3>
                <button
                  type="button"
                  onClick={() => setSessions([])}
                  className="flex items-center text-xs font-semibold text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Clear
                </button>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {sessions.slice().reverse().map((session, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg border-2 border-yellow-400"
                  >
                    <span className="text-sm font-semibold text-gray-700">
                      Session {sessions.length - index}
                    </span>
                    <span className="text-lg font-bold text-black">{formatTime(session)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
