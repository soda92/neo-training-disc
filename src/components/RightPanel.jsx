import React, { useState, useEffect } from 'react';
import ThreeCanvas from './ThreeCanvas.jsx';

function RightPanel({ activeTab, activeExercise, stats, settings, setSettings }) {
  const [boneCoords, setBoneCoords] = useState({
    pelvisY: '0.000',
    spineR: '0.000',
    lKneeR: '0.000',
    rKneeR: '0.000',
    lShoulderR: '0.000',
    rShoulderR: '0.000',
  });

  // Simulate coordinate data fluctuations to match the Matrix visual aesthetic
  useEffect(() => {
    let frameId;
    const updateCoords = () => {
      const time = Date.now() * 0.002;
      let pY = 0.0;
      let sR = 0.0;
      let lK = 0.0;
      let rK = 0.0;
      let lS = 0.0;
      let rS = 0.0;

      // Adjust coordinate reads based on what exercise is selected
      if (activeExercise === 'squats') {
        const cycle = Math.sin(time * 2.0);
        pY = (cycle * 0.4).toFixed(3);
        sR = (cycle * 0.1).toFixed(3);
        lK = (-cycle * 0.8).toFixed(3);
        rK = (-cycle * 0.8).toFixed(3);
      } else if (activeExercise === 'lunges') {
        const cycle = Math.sin(time * 1.5);
        pY = (-Math.abs(cycle) * 0.3).toFixed(3);
        lK = (cycle > 0 ? cycle * 0.9 : 0).toFixed(3);
        rK = (cycle < 0 ? -cycle * 0.9 : 0).toFixed(3);
      } else if (activeExercise === 'plank') {
        pY = (-0.5 + Math.sin(time * 5.0) * 0.02).toFixed(3); // slight breathing shake
        lS = (Math.sin(time * 2) > 0 ? 0.3 : 0).toFixed(3);
        rS = (Math.sin(time * 2) <= 0 ? 0.3 : 0).toFixed(3);
      } else if (activeExercise === 'ma-bu') {
        pY = '-0.450';
        lK = '-0.950';
        rK = '-0.950';
      } else if (activeExercise === 'inhale' || activeExercise === 'exhale') {
        const cycle = activeExercise === 'inhale' ? Math.sin(time) * 0.05 : -Math.sin(time) * 0.05;
        pY = cycle.toFixed(3);
        sR = (cycle * 0.2).toFixed(3);
      } else {
        // Standby breathing shake
        pY = (Math.sin(time * 0.5) * 0.02).toFixed(3);
      }

      setBoneCoords({
        pelvisY: pY,
        spineR: sR,
        lKneeR: lK,
        rKneeR: rK,
        lShoulderR: lS,
        rShoulderR: rS,
      });

      frameId = requestAnimationFrame(updateCoords);
    };

    updateCoords();
    return () => cancelAnimationFrame(frameId);
  }, [activeExercise]);

  const handleSettingChange = (key, val) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: parseFloat(val) };
      
      // If updating scanlines intensity, update the overlay directly in the DOM
      if (key === 'scanlineIntensity') {
        const overlay = document.querySelector('.crt-overlay');
        if (overlay) {
          overlay.style.opacity = parseFloat(val);
        }
      }
      return next;
    });
  };

  return (
    <section className="right-panel">
      {/* 3D WebGL Viewport */}
      <div className="canvas-container">
        {/* Diagnostics HUD Display */}
        <div className="canvas-hud">
          <div className="hud-line">PROGRAM_ID: <b style={{ color: '#fff' }}>{activeExercise.toUpperCase()}.EXE</b></div>
          <div className="hud-line">VIRTUAL_MATRIX: <b style={{ color: '#fff' }}>LOADING_CONSTRUCT</b></div>
          <div className="hud-line">KINESIOLOGY_TELEMETRY:</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', paddingLeft: '8px', fontSize: '10px', color: 'var(--matrix-dim)' }}>
            <span>PELVIS.Y: <b style={{ color: 'var(--matrix-bright)' }}>{boneCoords.pelvisY}</b></span>
            <span>SPINE.R_X: <b style={{ color: 'var(--matrix-bright)' }}>{boneCoords.spineR}</b></span>
            <span>KNEE_L.R_X: <b style={{ color: 'var(--matrix-bright)' }}>{boneCoords.lKneeR}</b></span>
            <span>KNEE_R.R_X: <b style={{ color: 'var(--matrix-bright)' }}>{boneCoords.rKneeR}</b></span>
            <span>SHOULDER_L.R: <b style={{ color: 'var(--matrix-bright)' }}>{boneCoords.lShoulderR}</b></span>
            <span>SHOULDER_R.R: <b style={{ color: 'var(--matrix-bright)' }}>{boneCoords.rShoulderR}</b></span>
          </div>
        </div>

        {/* 3D Canvas rendering standard Three.js */}
        <ThreeCanvas activeTab={activeTab} activeExercise={activeExercise} settings={settings} />

        {/* Bottom Panel HUD Controls */}
        <div className="hud-bottom">
          {/* Diagnostic Stats */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', backgroundColor: 'rgba(2,4,2,0.85)', padding: '8px', border: '1px solid var(--matrix-dark)', fontSize: '11px' }}>
            <div>ADENOSINE_PRESSURE: <strong style={{ color: '#fff' }}>{stats.adenosinePsi}</strong></div>
            <div>HEART_BEAT: <strong style={{ color: '#fff' }}>{stats.heartHz}</strong></div>
            <div style={{ fontSize: '10px', color: 'var(--matrix-dim)' }}>{stats.flowState}</div>
          </div>

          {/* Console Sliders */}
          <div className="controls-overlay">
            <h4>matrix console controls</h4>
            
            <div className="control-row">
              <label>DUMMY_SPEED:</label>
              <input 
                type="range" 
                min="0.1" 
                max="2.0" 
                step="0.1" 
                value={settings.rotationSpeed}
                onChange={(e) => handleSettingChange('rotationSpeed', e.target.value)} 
              />
              <span style={{ width: '25px', textAlign: 'right' }}>{settings.rotationSpeed.toFixed(1)}x</span>
            </div>

            <div className="control-row">
              <label>GRID_WARP:</label>
              <input 
                type="range" 
                min="0.0" 
                max="1.5" 
                step="0.1" 
                value={settings.gridDeformation}
                onChange={(e) => handleSettingChange('gridDeformation', e.target.value)} 
              />
              <span style={{ width: '25px', textAlign: 'right' }}>{settings.gridDeformation.toFixed(1)}</span>
            </div>

            <div className="control-row">
              <label>SCANLINES:</label>
              <input 
                type="range" 
                min="0.1" 
                max="1.0" 
                step="0.05" 
                value={settings.scanlineIntensity}
                onChange={(e) => handleSettingChange('scanlineIntensity', e.target.value)} 
              />
              <span style={{ width: '25px', textAlign: 'right' }}>{Math.round(settings.scanlineIntensity * 100)}%</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default RightPanel;
