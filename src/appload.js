import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar } from '@capacitor/status-bar';

document.addEventListener('DOMContentLoaded', () => {
  StatusBar.hide();
  SplashScreen.hide();
});

// Scale the UI for better touch interaction on tablets
// This makes the GP/MicroBlocks VM think the screen is smaller, then scales up visually
function setupUIScale() {
  const screenWidth = window.screen.width;

  // Only apply scaling on tablets (600px+ width)
  if (screenWidth < 600) return;

  const scaleFactor = 1.5; // 1.5x zoom - adjust as needed
  window.gpUIScaleFactor = scaleFactor; // Store for touch coordinate adjustment

  // Override window.innerWidth and window.innerHeight so MicroBlocks renders at a smaller size
  const realInnerWidth = window.innerWidth;
  const realInnerHeight = window.innerHeight;

  Object.defineProperty(window, 'innerWidth', {
    get: function() { return Math.round(realInnerWidth / scaleFactor); }
  });
  Object.defineProperty(window, 'innerHeight', {
    get: function() { return Math.round(realInnerHeight / scaleFactor); }
  });

  // Apply CSS transform to scale the canvas up
  const style = document.createElement('style');
  style.textContent = `
    #canvas {
      transform-origin: top left;
      transform: scale(${scaleFactor});
    }
    body, html {
      width: 100vw;
      height: 100vh;
      overflow: hidden;
      margin: 0;
      padding: 0;
    }
  `;
  document.head.appendChild(style);

  console.log(`UI scale setup: ${scaleFactor}x zoom (reported size: ${window.innerWidth}x${window.innerHeight})`);
}

// Set MicroBlocks preferences for larger blocks
function setMicroBlocksPreferences() {
  try {
    const existingPrefs = localStorage.getItem('MicroBlocksPrefs');
    let prefs = existingPrefs ? JSON.parse(existingPrefs) : {};

    // Set larger block size for better touch interaction (150% = 1.5x normal size)
    if (!prefs.blockSizePercent) {
      prefs.blockSizePercent = 150;
    }

    localStorage.setItem('MicroBlocksPrefs', JSON.stringify(prefs));
    console.log('MicroBlocks preferences set:', prefs);
  } catch (error) {
    console.log('Could not set MicroBlocks preferences:', error);
  }
}

// Apply UI scale and preferences before MicroBlocks loads
setupUIScale();
setMicroBlocksPreferences();

// Load Calliope mini starter project on app startup
async function loadCalliopeStarterProject() {
  try {
    const response = await fetch('calliope-starter.ubp');
    if (response.ok) {
      const contents = await response.arrayBuffer();
      // Convert filename to UTF8 array as expected by GP
      const fileName = 'calliope-starter.ubp';
      const encoder = new TextEncoder();
      const nameBytes = Array.from(encoder.encode(fileName));

      // Wait for GP to be ready, then queue the file for loading
      const waitForGP = setInterval(() => {
        if (typeof GP !== 'undefined' && GP.droppedFiles) {
          clearInterval(waitForGP);
          GP.droppedFiles.push({ name: nameBytes, contents: contents });
          console.log('Calliope starter project queued for loading');
        }
      }, 500);

      // Timeout after 10 seconds
      setTimeout(() => clearInterval(waitForGP), 10000);
    }
  } catch (error) {
    console.log('Could not load Calliope starter project:', error);
  }
}

// Start loading after a delay to let MicroBlocks initialize
setTimeout(loadCalliopeStarterProject, 2000);

