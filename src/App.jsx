import React, { useState, useEffect } from 'react';
import LeftPanel from './components/LeftPanel.jsx';
import RightPanel from './components/RightPanel.jsx';

function App() {
  const [activeTab, setActiveTab] = useState('intro'); // 'intro', 'pathway-a', 'pathway-b', 'sleep-transitions'
  const [activeExercise, setActiveExercise] = useState('none'); // squats, lunges, etc.
  
  // Custom HUD and diagnostic stats simulation
  const [stats, setStats] = useState({
    genLoad: '0.00%',
    adenosinePsi: '12%',
    heartHz: '72 BPM',
    flowState: '50% DISCIPLINE / 50% FLOW',
    operatorStatus: 'STANDBY',
  });

  // Settings customizable by user sliders
  const [settings, setSettings] = useState({
    rotationSpeed: 0.5,
    gridDeformation: 0.4,
    scanlineIntensity: 0.85,
    matrixCodeSpeed: 1.0
  });

  // Dynamic simulation of metrics based on user action
  useEffect(() => {
    let interval = setInterval(() => {
      // Simulate random fluctuations in console load
      const loadVal = (Math.random() * 4 + 2).toFixed(2) + '%';
      
      setStats(prev => {
        let adenosineVal = parseInt(prev.adenosinePsi);
        let heartVal = parseInt(prev.heartHz);
        let flowText = prev.flowState;
        let opStatus = 'STANDBY';

        if (activeTab === 'pathway-a') {
          opStatus = 'LOAD_INTENSE';
          adenosineVal = Math.min(95, adenosineVal + 1); // physical load increases sleep pressure
          heartVal = Math.min(145, Math.max(105, heartVal + (activeExercise !== 'none' ? 2 : -1))); // higher pulse
          flowText = '85% DISCIPLINE / 15% FLOW';
        } else if (activeTab === 'pathway-b') {
          opStatus = 'FLOW_ACTIVE';
          adenosineVal = Math.min(95, adenosineVal + 1);
          heartVal = Math.max(75, Math.min(100, heartVal + (activeExercise !== 'none' ? -1 : -2))); // calm pulse
          flowText = '20% DISCIPLINE / 80% FLOW';
        } else if (activeTab === 'sleep-transitions') {
          opStatus = 'RESET_SEQUENCE';
          adenosineVal = Math.max(12, adenosineVal - 1); // transitioning to sleep drops active load
          heartVal = Math.max(55, heartVal - 2); // downshifts heart rate
          flowText = '5% DISCIPLINE / 95% FLOW';
        } else {
          opStatus = 'STANDBY';
          heartVal = Math.max(70, Math.min(80, heartVal + (Math.random() > 0.5 ? 1 : -1)));
        }

        return {
          genLoad: loadVal,
          adenosinePsi: `${adenosineVal}%`,
          heartHz: `${heartVal} BPM`,
          flowState: flowText,
          operatorStatus: opStatus,
        };
      });
    }, 1500);

    return () => clearInterval(interval);
  }, [activeTab, activeExercise]);

  // Keyboard navigation for traversing tabs and exercises via arrow keys
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Avoid intercepting arrow keys if typing in interactive inputs
      if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') {
        return;
      }

      const tabs = ['intro', 'pathway-a', 'pathway-b', 'sleep-transitions'];
      
      const tabExercises = {
        'intro': [],
        'pathway-a': ['squats', 'lunges', 'bridges', 'plank', 'wall-sit'],
        'pathway-b': ['ma-bu', 'downward-dog', 'seated-twist', 'malasana', 'forward-fold'],
        'sleep-transitions': ['water-fire', 'xin-zhai']
      };

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const currentIdx = tabs.indexOf(activeTab);
        const nextIdx = (currentIdx - 1 + tabs.length) % tabs.length;
        handleTabChange(tabs[nextIdx]);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const currentIdx = tabs.indexOf(activeTab);
        const nextIdx = (currentIdx + 1) % tabs.length;
        handleTabChange(tabs[nextIdx]);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const exercises = tabExercises[activeTab] || [];
        if (exercises.length > 0) {
          const currentIdx = exercises.indexOf(activeExercise);
          const nextIdx = currentIdx === -1 ? exercises.length - 1 : (currentIdx - 1 + exercises.length) % exercises.length;
          setActiveExercise(exercises[nextIdx]);
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const exercises = tabExercises[activeTab] || [];
        if (exercises.length > 0) {
          const currentIdx = exercises.indexOf(activeExercise);
          const nextIdx = currentIdx === -1 ? 0 : (currentIdx + 1) % exercises.length;
          setActiveExercise(exercises[nextIdx]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, activeExercise]);

  // Adjust active exercise when shifting tabs
  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    if (tabId === 'intro') {
      setActiveExercise('none');
    } else if (tabId === 'pathway-a') {
      setActiveExercise('squats');
    } else if (tabId === 'pathway-b') {
      setActiveExercise('ma-bu');
    } else if (tabId === 'sleep-transitions') {
      setActiveExercise('water-fire');
    }
  };

  return (
    <>
      {/* Console Header */}
      <header className="console-header">
        <div>
          <span style={{ color: '#00ff66', fontWeight: 'bold' }}>NEBULAE_LOADER // </span>
          <span style={{ color: '#008833' }}>PORT_3_ACTIVE</span>
        </div>
        <div className="console-title">NEO_TRAINING_DISC_v1.0.4</div>
        <div className="console-stats">
          <span>SYS.LOAD: <b style={{ color: '#fff' }}>{stats.genLoad}</b></span>
          <span>SYS.STATUS: <b style={{ color: '#fff' }}>{stats.operatorStatus}</b></span>
        </div>
      </header>

      {/* Console Body */}
      <main className="console-body">
        <LeftPanel 
          activeTab={activeTab} 
          onTabChange={handleTabChange}
          activeExercise={activeExercise}
          setActiveExercise={setActiveExercise}
        />
        <RightPanel 
          activeTab={activeTab}
          activeExercise={activeExercise}
          stats={stats}
          settings={settings}
          setSettings={setSettings}
        />
      </main>
    </>
  );
}

export default App;
