import React, { useState, useEffect, useRef } from 'react';

// Web Audio API Sound Synthesizer for Matrix Terminal Audio
const playBeep = (type = 'square', freq = 600, duration = 0.1) => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    
    gain.gain.setValueAtTime(0.02, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {
    // Ignore audio context block warnings
  }
};

function LeftPanel({ activeTab, onTabChange, activeExercise, setActiveExercise }) {
  // Pathway A Circuit states
  const [circuitRunning, setCircuitRunning] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [secondsRemaining, setSecondsRemaining] = useState(45);
  const [circuitState, setCircuitState] = useState('work'); // 'work' or 'rest'
  const [roundNumber, setRoundNumber] = useState(1);
  const circuitTimerRef = useRef(null);

  // Auto-scroll the active exercise card into view when selected via keyboard/clicks
  useEffect(() => {
    const activeCard = document.querySelector('.exercise-card.active');
    if (activeCard) {
      activeCard.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    }
  }, [activeExercise]);

  // Pathway A exercises definitions
  const pathwayAExercises = [
    { id: 'squats', name: 'Tempo Squats (3-0-3)', duration: 45, rest: 15, desc: 'Lower for 3s, ascend for 3s. No momentum. Target: glycogen depletion without overheating.' },
    { id: 'lunges', name: 'Alternating Reverse Lunges', duration: 45, rest: 15, desc: 'Step back, knee just above ground. Mirrors cycling mechanics under load.' },
    { id: 'bridges', name: 'Glute Bridges (or Single-Leg)', duration: 45, rest: 15, desc: 'Drive through heels, squeeze glutes at apex. Promotes conscious muscular contraction.' },
    { id: 'plank', name: 'Plank Shoulder Taps', duration: 45, rest: 15, desc: 'Rigid push-up hold, alternate shoulder taps. Hips must remain completely level.' },
    { id: 'wall-sit', name: 'Static Wall Sit', duration: 45, rest: 15, desc: 'Press flat against wall at 90 deg. Hold with slow nasal breaths. Accept the muscular burn.' }
  ];

  // Pathway B exercises definitions
  const pathwayBExercises = [
    { id: 'ma-bu', name: 'Active Horse Stance (Ma Bu - 马步)', desc: 'Feet wide, thighs near parallel, spine erect. 5-8 slow deep breaths to ground a racing mind.' },
    { id: 'down-dog', name: 'Downward Dog to Plank Flow', desc: 'Transition fluidly on breath between plank and downward dog. 8 full breath cycles.' },
    { id: 'crescent', name: 'Crescent Lunge Active Hold', desc: 'Step far forward, back leg straight, arms overhead. Stretch hip flexors. 5 breaths per side.' },
    { id: 'malasana', name: 'Deep Squat Hold (Malasana)', desc: 'Lowest squat, heels flat, elbows pushing knees outward. Releases ankles/lower back. 1 minute.' },
    { id: 'forward-fold', name: 'Seated Forward Fold (Paschimottanasana)', desc: 'Sit, hinge at hips, reach forward, relax neck. Long, slow exhalations. 2 minutes.' }
  ];

  // Part 3: Sleep transitions states
  const [breathRunning, setBreathRunning] = useState(false);
  const [breathPhase, setBreathPhase] = useState('inhale'); // 'inhale', 'hold', 'exhale'
  const [breathSeconds, setBreathSeconds] = useState(4);
  const breathTimerRef = useRef(null);
  const breathingAudioOsc = useRef(null);
  const breathingAudioGain = useRef(null);
  const audioCtxRef = useRef(null);

  // Synthesize breathing guide hum
  const startBreathingSound = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'triangle'; // Smooth hum
      osc.frequency.setValueAtTime(100, ctx.currentTime); // Low hum
      
      gain.gain.setValueAtTime(0.01, ctx.currentTime);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      
      breathingAudioOsc.current = osc;
      breathingAudioGain.current = gain;
    } catch (e) {}
  };

  const stopBreathingSound = () => {
    try {
      if (breathingAudioOsc.current) {
        breathingAudioOsc.current.stop();
        breathingAudioOsc.current.disconnect();
        breathingAudioOsc.current = null;
      }
      if (breathingAudioGain.current) {
        breathingAudioGain.current.disconnect();
        breathingAudioGain.current = null;
      }
    } catch (e) {}
  };

  const updateBreathingSound = (phase) => {
    try {
      const gain = breathingAudioGain.current;
      const osc = breathingAudioOsc.current;
      const ctx = audioCtxRef.current;
      if (!gain || !osc || !ctx) return;

      if (phase === 'inhale') {
        // Frequency rises slightly, volume increases
        osc.frequency.linearRampToValueAtTime(130, ctx.currentTime + 4);
        gain.gain.linearRampToValueAtTime(0.03, ctx.currentTime + 4);
      } else if (phase === 'hold') {
        // High frequency static hum
        osc.frequency.setValueAtTime(130, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.02, ctx.currentTime + 1);
      } else if (phase === 'exhale') {
        // Frequency falls to deep low, volume drops slowly
        osc.frequency.linearRampToValueAtTime(80, ctx.currentTime + 8);
        gain.gain.linearRampToValueAtTime(0.005, ctx.currentTime + 8);
      }
    } catch (e) {}
  };

  // Track Pathway A Circuit Timer
  useEffect(() => {
    if (circuitRunning) {
      setActiveExercise(pathwayAExercises[currentStepIndex].id);
      
      circuitTimerRef.current = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            playBeep('square', 880, 0.25); // double length high beep for transition
            
            if (circuitState === 'work') {
              // Transition to rest
              setCircuitState('rest');
              return pathwayAExercises[currentStepIndex].rest;
            } else {
              // Transition back to work, move to next exercise
              setCircuitState('work');
              if (currentStepIndex === pathwayAExercises.length - 1) {
                // End of round
                if (roundNumber >= 4) {
                  // Workout complete
                  setCircuitRunning(false);
                  clearInterval(circuitTimerRef.current);
                  playBeep('triangle', 523.25, 0.6); // low chord beep
                  setActiveExercise('none');
                  return 0;
                } else {
                  setRoundNumber((r) => r + 1);
                  setCurrentStepIndex(0);
                  return pathwayAExercises[0].duration;
                }
              } else {
                setCurrentStepIndex((idx) => idx + 1);
                return pathwayAExercises[currentStepIndex + 1].duration;
              }
            }
          }
          // Normal countdown beep at 3, 2, 1 seconds
          if (prev <= 4 && prev > 1) {
            playBeep('square', 440, 0.08);
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(circuitTimerRef.current);
    }

    return () => clearInterval(circuitTimerRef.current);
  }, [circuitRunning, currentStepIndex, circuitState, roundNumber]);

  // Track 4-7-8 Breathing Pacer
  useEffect(() => {
    if (breathRunning) {
      setActiveExercise(breathPhase === 'inhale' ? 'inhale' : breathPhase === 'hold' ? 'hold' : 'exhale');
      startBreathingSound();
      updateBreathingSound(breathPhase);

      breathTimerRef.current = setInterval(() => {
        setBreathSeconds((prev) => {
          if (prev <= 1) {
            if (breathPhase === 'inhale') {
              setBreathPhase('hold');
              updateBreathingSound('hold');
              playBeep('triangle', 330, 0.15); // soft hold chord
              return 7;
            } else if (breathPhase === 'hold') {
              setBreathPhase('exhale');
              updateBreathingSound('exhale');
              playBeep('triangle', 220, 0.15); // soft exhale chord
              return 8;
            } else {
              setBreathPhase('inhale');
              updateBreathingSound('inhale');
              playBeep('triangle', 440, 0.15); // soft inhale chord
              return 4;
            }
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(breathTimerRef.current);
      stopBreathingSound();
    }

    return () => {
      clearInterval(breathTimerRef.current);
      stopBreathingSound();
    };
  }, [breathRunning, breathPhase]);

  // Cleanup audio contexts on unmount
  useEffect(() => {
    return () => {
      stopBreathingSound();
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
    };
  }, []);

  const handleExerciseClick = (id) => {
    if (!circuitRunning && activeTab === 'pathway-a') {
      setActiveExercise(id);
      const index = pathwayAExercises.findIndex((ex) => ex.id === id);
      setCurrentStepIndex(index);
      setSecondsRemaining(pathwayAExercises[index].duration);
      setCircuitState('work');
    } else if (activeTab === 'pathway-b') {
      setActiveExercise(id);
    } else if (activeTab === 'sleep-transitions') {
      setActiveExercise(id);
    }
    playBeep('square', 600, 0.05);
  };

  const handleTabClick = (tabId) => {
    // Clear running states on tab switch
    setCircuitRunning(false);
    setBreathRunning(false);
    onTabChange(tabId);
    playBeep('square', 800, 0.08);
  };

  return (
    <section className="left-panel">
      {/* Tab Navigation */}
      <nav className="left-panel-nav">
        <button 
          className={`nav-tab ${activeTab === 'intro' ? 'active' : ''}`}
          onClick={() => handleTabClick('intro')}
        >
          [SYS.INTRO]
        </button>
        <button 
          className={`nav-tab ${activeTab === 'pathway-a' ? 'active' : ''}`}
          onClick={() => handleTabClick('pathway-a')}
        >
          [SYS.PATH_A]
        </button>
        <button 
          className={`nav-tab ${activeTab === 'pathway-b' ? 'active' : ''}`}
          onClick={() => handleTabClick('pathway-b')}
        >
          [SYS.PATH_B]
        </button>
        <button 
          className={`nav-tab ${activeTab === 'sleep-transitions' ? 'active' : ''}`}
          onClick={() => handleTabClick('sleep-transitions')}
        >
          [SYS.SLEEP_RESET]
        </button>
      </nav>

      {/* Panel Scrollable Content */}
      <div className="left-panel-content">
        {activeTab === 'intro' && (
          <>
            <h1 className="doc-title">Balanced Movement: Indoor Workout</h1>
            <p className="meta-info">RESTORE_BIOLOGICAL_RHYTHMS // ACCELERATE_SLEEP_PRESSURE</p>
            
            <p style={{ color: '#00cc55' }}>
              When external conditions—such as extreme summer heat—disrupt our regular outdoor routines like cycling, our bodies can lose their established biological rhythms. This console provides a highly adaptable indoor exercise blueprint designed to restore that vital physical load and rebuild deep sleep pressure.
            </p>

            <h2 className="section-title">The Philosophy: Control & Freedom</h2>
            <p>
              Modern sports science and ancient Chinese philosophy arrive at the exact same conclusion: true health requires a dynamic equilibrium. Physical stress creates the structural void needed for profound restoration.
            </p>

            <table className="matrix-table">
              <thead>
                <tr>
                  <th>Concept</th>
                  <th>Physiological Mechanism</th>
                  <th>Philosophical Alignment</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ color: '#fff', fontWeight: 'bold' }}>CONTROL & DISCIPLINE</td>
                  <td>
                    <strong>Adenosine Accumulation:</strong> High-effort movement accelerates sleep pressure.<br />
                    <strong>Thermoregulation:</strong> Deep muscular work triggers a core temperature drop later, signaling the brain to sleep.
                  </td>
                  <td>
                    <strong>Confucianism (儒家) & Legalism (法家):</strong> Physical cultivation acts as a daily ritual (Li - 礼). Stability under tension asserts the mind's governance over physical chaos.
                  </td>
                </tr>
                <tr>
                  <td style={{ color: '#fff', fontWeight: 'bold' }}>FREEDOM & FLOW</td>
                  <td>
                    <strong>Autonomic Regulation:</strong> Lowering sympathetic drive (fight-or-flight) via controlled breathing allows parasympathetic shift.
                  </td>
                  <td>
                    <strong>Daoism (道家):</strong> Achieving a state of spontaneous alignment (Ziran - 自然). Rather than a rigid machine, movement fosters an empty mind (Xin Zhai - 心斋).
                  </td>
                </tr>
              </tbody>
            </table>

            <div style={{ border: '1px solid var(--matrix-dark)', padding: '12px', fontSize: '12px', backgroundColor: 'rgba(0, 44, 16, 0.05)' }}>
              <span style={{ color: '#fff', fontWeight: 'bold' }}>SYSTEM INSTRUCTIONS:</span> Select <strong style={{ color: '#00ff66' }}>[SYS.PATH_A]</strong> for high-intensity muscular depletion, or <strong style={{ color: '#00ff66' }}>[SYS.PATH_B]</strong> for slow flow and grounding. Transition to sleep using <strong style={{ color: '#00ff66' }}>[SYS.SLEEP_RESET]</strong>.
            </div>
          </>
        )}

        {activeTab === 'pathway-a' && (
          <>
            <h1 className="doc-title">Pathway A: Core & Lower-Body Endurance</h1>
            <p className="meta-info">LOAD_TYPE: GLYCOGEN_DEPLETION // CARDIO_HEAT_LIMIT: ON</p>
            
            <p>
              Best for days when you miss the heavy muscular load of cycling. This routine targets large muscle groups to burn glycogen rapidly without generating excessive cardiovascular core heat.
            </p>

            <h2 className="section-title">Circuit Exercises</h2>
            <div className="exercise-list">
              {pathwayAExercises.map((ex, idx) => (
                <div 
                  key={ex.id}
                  className={`exercise-card ${activeExercise === ex.id ? 'active' : ''} ${circuitRunning && currentStepIndex === idx ? 'running' : ''}`}
                  onClick={() => handleExerciseClick(ex.id)}
                >
                  <div className="exercise-header">
                    <span>{idx + 1}. {ex.name}</span>
                    <span>{ex.duration}s / {ex.rest}s</span>
                  </div>
                  <div className="exercise-desc">{ex.desc}</div>
                </div>
              ))}
            </div>

            {/* Circuit Runner Panel */}
            <div className="runner-panel">
              <div className="runner-header">
                <span>TRAINING_CYCLE // ROUND_{roundNumber}_OF_4</span>
                <span style={{ color: circuitState === 'work' ? 'var(--matrix-bright)' : 'var(--matrix-alert)' }}>
                  {circuitState === 'work' ? '[ ACTIVE_WORK ]' : '[ REST_BUFFER ]'}
                </span>
              </div>
              
              <div className="runner-timer-display" style={{ color: circuitState === 'work' ? 'var(--matrix-bright)' : 'var(--matrix-alert)' }}>
                {String(Math.floor(secondsRemaining / 60)).padStart(2, '0')}:
                {String(secondsRemaining % 60).padStart(2, '0')}
              </div>

              <div className="runner-state">
                {circuitRunning 
                  ? `CURRENT: ${pathwayAExercises[currentStepIndex].name}`
                  : "ROUTINE_STANDBY"
                }
              </div>

              <div className="runner-progress-bar" style={{ borderColor: circuitState === 'work' ? 'var(--matrix-dim)' : 'var(--matrix-alert)' }}>
                <div 
                  className="runner-progress-fill"
                  style={{
                    backgroundColor: circuitState === 'work' ? 'var(--matrix-bright)' : 'var(--matrix-alert)',
                    boxShadow: `0 0 8px ${circuitState === 'work' ? 'var(--matrix-bright)' : 'var(--matrix-alert)'}`,
                    width: `${(secondsRemaining / (circuitState === 'work' ? pathwayAExercises[currentStepIndex].duration : pathwayAExercises[currentStepIndex].rest)) * 100}%`
                  }}
                />
              </div>

              <div className="runner-controls">
                {!circuitRunning ? (
                  <button onClick={() => { setCircuitRunning(true); playBeep('square', 800, 0.1); }}>
                    START_TRAINING_RUN
                  </button>
                ) : (
                  <button onClick={() => { setCircuitRunning(false); playBeep('square', 400, 0.1); }}>
                    PAUSE_RUN
                  </button>
                )}
                <button 
                  onClick={() => {
                    setCircuitRunning(false);
                    setCurrentStepIndex(0);
                    setSecondsRemaining(pathwayAExercises[0].duration);
                    setCircuitState('work');
                    setRoundNumber(1);
                    setActiveExercise(pathwayAExercises[0].id);
                    playBeep('square', 300, 0.2);
                  }}
                >
                  RESET_CYCLE
                </button>
              </div>
            </div>
          </>
        )}

        {activeTab === 'pathway-b' && (
          <>
            <h1 className="doc-title">Pathway B: Isometric & Flexibility Flow</h1>
            <p className="meta-info">LOAD_TYPE: ISO_TENSION_DAOYIN // SYMPATHETIC_DOWNREGULATION: ON</p>

            <p>
              Best for days when your body feels heavy or sluggish, but your mind is buzzing with stray thoughts. This tracks with ancient Daoist Daoyin (导引) practices, using mindful physical stress to ground a racing mind.
            </p>

            <h2 className="section-title">Flow Movements</h2>
            <div className="exercise-list">
              {pathwayBExercises.map((ex, idx) => (
                <div 
                  key={ex.id}
                  className={`exercise-card ${activeExercise === ex.id ? 'active' : ''}`}
                  onClick={() => handleExerciseClick(ex.id)}
                >
                  <div className="exercise-header">
                    <span>* {ex.name}</span>
                  </div>
                  <div className="exercise-desc">{ex.desc}</div>
                </div>
              ))}
            </div>

            <div style={{ border: '1px solid var(--matrix-dark)', padding: '12px', fontSize: '11px', marginTop: '10px' }}>
              <strong style={{ color: '#fff' }}>HOW TO PRACTICE:</strong> Move fluidly between these shapes, syncing each shift with long, nose-only diaphragmatic breaths. Adjust the 3D grid speed on the controls panel to visual pace your postures.
            </div>
          </>
        )}

        {activeTab === 'sleep-transitions' && (
          <>
            <h1 className="doc-title">Sleep Transition Reset</h1>
            <p className="meta-info">DECREASE_HEART_FIRE // RESET_AUTONOMIC_STATE</p>

            <p>
              If you experience a "tired body, wired mind" state late at night, avoid forcing the mind into compliance. Instead, implement this two-step alchemical reset:
            </p>

            <div className="exercise-list">
              <div 
                className={`exercise-card ${activeExercise === 'water-fire' ? 'active' : ''}`}
                onClick={() => handleExerciseClick('water-fire')}
              >
                <div className="exercise-header">
                  <span>1. The Water-Fire Balance (水火交融)</span>
                </div>
                <div className="exercise-desc">
                  Splash cold water on your face or run it over your wrists for 30 seconds. This triggers the mammalian dive reflex, physically lowering your heart rate and grounding the ascending "Heart-Fire" into cooling "Kidney-Water".
                </div>
              </div>

              <div 
                className={`exercise-card ${activeExercise === 'xin-zhai' ? 'active' : ''}`}
                onClick={() => handleExerciseClick('xin-zhai')}
              >
                <div className="exercise-header">
                  <span>2. Fasting of the Heart (Xin Zhai - 心斋)</span>
                </div>
                <div className="exercise-desc">
                  Return to bed and adopt the 4-7-8 breathing technique. Let thoughts drift through the mind like an empty room, anchoring your entire awareness solely to the rise and fall of your breath.
                </div>
              </div>
            </div>

            {/* Breathing Pacer Panel */}
            <div className="breathing-panel">
              <div style={{ textTransform: 'uppercase', fontWeight: 'bold', fontSize: '11px', borderBottom: '1px solid var(--matrix-dark)', width: '100%', paddingBottom: '4px' }}>
                RESPIRATOR_PACER // 4-7-8_FLOW
              </div>

              <div className="breathing-circle-container">
                <div 
                  className="breathing-circle-glow"
                  style={{
                    transform: breathRunning 
                      ? breathPhase === 'inhale' 
                        ? `scale(${1.0 + ((4 - breathSeconds) / 4) * 1.5})` 
                        : breathPhase === 'hold' 
                          ? `scale(2.5)` 
                          : `scale(${2.5 - ((8 - breathSeconds) / 8) * 1.5})`
                      : 'scale(1.0)',
                    backgroundColor: breathPhase === 'hold' ? '#00ff66' : breathPhase === 'exhale' ? '#0088cc' : '#00ffaa',
                    boxShadow: breathPhase === 'exhale' ? '0 0 20px #0088cc' : '0 0 30px var(--matrix-bright)'
                  }}
                />
                <div className="breathing-timer">{breathRunning ? breathSeconds : "OFF"}</div>
              </div>

              <div className="breathing-instruction">
                {breathRunning 
                  ? breathPhase === 'inhale' 
                    ? ">>> INHALE (NASAL) <<<" 
                    : breathPhase === 'hold' 
                      ? "=== HOLD BREATH ===" 
                      : "<<< EXHALE (ORAL) >>>"
                  : "BREATH_PACER_READY"
                }
              </div>

              <div className="breath-phase-indicator">
                <div className={`breath-phase-dot ${breathPhase === 'inhale' && breathRunning ? 'active' : ''}`} title="Inhale (4s)"></div>
                <div className={`breath-phase-dot ${breathPhase === 'hold' && breathRunning ? 'active' : ''}`} title="Hold (7s)"></div>
                <div className={`breath-phase-dot ${breathPhase === 'exhale' && breathRunning ? 'active' : ''}`} title="Exhale (8s)"></div>
              </div>

              <div>
                <button 
                  onClick={() => {
                    setBreathRunning(!breathRunning);
                    setBreathPhase('inhale');
                    setBreathSeconds(4);
                    playBeep('square', 800, 0.08);
                  }}
                  style={{
                    borderColor: breathRunning ? 'var(--matrix-alert)' : 'var(--matrix-bright)',
                    color: breathRunning ? 'var(--matrix-alert)' : 'var(--matrix-bright)'
                  }}
                >
                  {breathRunning ? "HALT_PACE" : "ENGAGE_PACE"}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export default LeftPanel;
