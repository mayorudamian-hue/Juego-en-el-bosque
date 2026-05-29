import * as THREE from 'three';

// Procedural texture generator for high-performance offline-first rendering.
// Generates low or high resolution textures on demand.
export class TextureGenerator {
  private static cache: Record<string, THREE.CanvasTexture> = {};

  // Clear cache if resolution config changes
  public static clearCache() {
    Object.values(this.cache).forEach(texture => texture.dispose());
    this.cache = {};
  }

  // Get or generate a textured asset on-demand
  public static get(
    key: string,
    highRes: boolean,
    generatorFn: (highRes: boolean) => HTMLCanvasElement
  ): THREE.CanvasTexture {
    const cacheKey = `${key}_${highRes ? 'high' : 'low'}`;
    if (this.cache[cacheKey]) {
      return this.cache[cacheKey];
    }

    const canvas = generatorFn(highRes);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    
    // Set mipmaps and anisotropic filtering for PC gaming look
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    
    this.cache[cacheKey] = texture;
    return texture;
  }

  // 1. Rust brick/stone house wall texture
  public static createStoneWall(highRes: boolean): HTMLCanvasElement {
    const size = highRes ? 1024 : 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    // Base rustic stone color (warm muddy ochre, stone gray)
    ctx.fillStyle = '#bfa580';
    ctx.fillRect(0, 0, size, size);

    // Apply grain noise for stone realism
    const numPixels = size * size * 0.4;
    for (let i = 0; i < numPixels; i++) {
      const rx = Math.random() * size;
      const ry = Math.random() * size;
      const amount = (Math.random() - 0.5) * 35;
      ctx.fillStyle = `rgba(${175 + amount}, ${150 + amount}, ${115 + amount}, 0.25)`;
      ctx.fillRect(rx, ry, highRes ? 2 : 1, highRes ? 2 : 1);
    }

    // Draw irregular stonemasonry brick patterns
    const rows = highRes ? 8 : 4;
    const rowHeight = size / rows;
    ctx.strokeStyle = 'rgba(75, 65, 50, 0.45)';
    ctx.lineWidth = highRes ? 3 : 1.5;

    for (let r = 0; r < rows; r++) {
      const y = r * rowHeight;
      // Draw horizontal line
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();

      // Vertical offsets per brick row
      const brickWidth = size / (highRes ? 4 : 2);
      const shift = (r % 2) * (brickWidth / 2);
      for (let x = -brickWidth; x < size + brickWidth; x += brickWidth) {
        const finalX = x + shift + (Math.random() - 0.5) * (brickWidth * 0.15);
        ctx.beginPath();
        ctx.moveTo(finalX, y);
        ctx.lineTo(finalX, y + rowHeight);
        ctx.stroke();

        // Shading edges inside the stone
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.fillRect(finalX + 2, y + 2, brickWidth - 4, rowHeight - 4);
      }
    }

    // Overlay soft vignette
    const grd = ctx.createRadialGradient(size/2, size/2, size/4, size/2, size/2, size/2);
    grd.addColorStop(0, 'rgba(0,0,0,0)');
    grd.addColorStop(1, 'rgba(40, 32, 22, 0.3)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, size, size);

    return canvas;
  }

  // 2. Clay terracotta tile texture for beautiful angled roof
  public static createRoofTiles(highRes: boolean): HTMLCanvasElement {
    const size = highRes ? 512 : 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    // Terracotta dusty orange clay base
    ctx.fillStyle = '#aa5c38';
    ctx.fillRect(0, 0, size, size);

    // Weathered brown spots
    for (let h = 0; h < (highRes ? 200 : 40); h++) {
      ctx.fillStyle = 'rgba(60, 30, 15, 0.35)';
      ctx.beginPath();
      ctx.arc(Math.random() * size, Math.random() * size, Math.random() * (highRes ? 12 : 5), 0, Math.PI * 2);
      ctx.fill();
    }

    // Tile ribs (roof ripples)
    const cols = 8;
    const colWidth = size / cols;
    for (let c = 0; c < cols; c++) {
      const x = c * colWidth;

      // Dark shadow on left edge
      const gradient = ctx.createLinearGradient(x, 0, x + colWidth, 0);
      gradient.addColorStop(0, 'rgba(30, 10, 5, 0.7)');
      gradient.addColorStop(0.2, 'rgba(50, 20, 10, 0.1)');
      gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.0)');
      gradient.addColorStop(0.8, 'rgba(255, 255, 255, 0.15)'); // highlighted curve
      gradient.addColorStop(1, 'rgba(30, 10, 5, 0.75)');

      ctx.fillStyle = gradient;
      ctx.fillRect(x, 0, colWidth, size);

      // Horizontal overlaps lines
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      for (let y = 0; y < size; y += size / 4) {
        ctx.fillRect(x, y - (highRes ? 2 : 1), colWidth, highRes ? 3 : 1.5);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.fillRect(x, y + (highRes ? 1 : 0.5), colWidth, highRes ? 1.5 : 0.8);
      }
    }

    return canvas;
  }

  // 3. Realistic Tree Bark Texture
  public static createBark(highRes: boolean): HTMLCanvasElement {
    const size = highRes ? 512 : 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    // Forest deep brown base color
    ctx.fillStyle = '#4c3f35';
    ctx.fillRect(0, 0, size, size);

    // Dynamic longitudinal cracks
    const stripes = highRes ? 100 : 30;
    for (let s = 0; s < stripes; s++) {
      const width = Math.random() * (highRes ? 10 : 4) + 1;
      const x = Math.random() * size;
      const shade = Math.random() - 0.5;
      
      ctx.fillStyle = shade < 0 ? 'rgba(20, 15, 10, 0.75)' : 'rgba(120, 105, 90, 0.3)';
      
      ctx.beginPath();
      ctx.moveTo(x, 0);
      
      // Wobbling path down
      let currentX = x;
      for (let y = size / 5; y <= size; y += size / 5) {
        currentX += (Math.random() - 0.5) * (highRes ? 30 : 10);
        ctx.lineTo(currentX, y);
      }
      ctx.lineTo(currentX + width, size);
      
      // Return path
      for (let y = size - size / 5; y >= 0; y -= size / 5) {
        currentX -= (Math.random() - 0.5) * (highRes ? 35 : 12);
        ctx.lineTo(currentX + width, y);
      }
      ctx.closePath();
      ctx.fill();
    }

    return canvas;
  }

  // 4. Golden Autumn Leaves composite texture
  public static createAutumnLeaves(highRes: boolean): HTMLCanvasElement {
    const size = highRes ? 512 : 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    // Deep copper/forest floor base
    ctx.fillStyle = '#7a3e14';
    ctx.fillRect(0, 0, size, size);

    // Paint thousands of overlapping miniature leaves
    const leavesCount = highRes ? 800 : 150;
    const leafColors = [
      '#e58319', // Orange
      '#cc4d11', // Reddish Copper
      '#f2a922', // Amber Yellow
      '#ffcc33', // Bright Yellow
      '#994e1b', // Brown
      '#662909'  // Roasted chestnut
    ];

    for (let i = 0; i < leavesCount; i++) {
      const lx = Math.random() * size;
      const ly = Math.random() * size;
      const lsize = Math.random() * (highRes ? 18 : 7) + (highRes ? 5 : 2);
      const angle = Math.random() * Math.PI * 2;
      const color = leafColors[Math.floor(Math.random() * leafColors.length)];

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(angle);

      // Simple leaf drawing
      ctx.fillStyle = color;
      ctx.beginPath();
      // Ellipse leaf shape
      ctx.ellipse(0, 0, lsize, lsize * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Center vein
      ctx.strokeStyle = 'rgba(0,0,0,0.2)';
      ctx.lineWidth = highRes ? 1.5 : 0.7;
      ctx.beginPath();
      ctx.moveTo(-lsize, 0);
      ctx.lineTo(lsize, 0);
      ctx.stroke();

      ctx.restore();
    }

    // Apply vignette
    const grd = ctx.createRadialGradient(size/2, size/2, size/3, size/2, size/2, size/2);
    grd.addColorStop(0, 'rgba(0,0,0,0)');
    grd.addColorStop(1, 'rgba(20, 10, 0, 0.4)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, size, size);

    return canvas;
  }

  // 5. Mossy forest ground with leaves texture
  public static createForestGround(highRes: boolean): HTMLCanvasElement {
    const size = highRes ? 1024 : 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    // Warm deep fertile golden earth brown/green
    ctx.fillStyle = '#4c341b';
    ctx.fillRect(0, 0, size, size);

    // Moss gradients green/yellow
    for (let i = 0; i < (highRes ? 50 : 15); i++) {
      const mx = Math.random() * size;
      const my = Math.random() * size;
      const mradius = Math.random() * (highRes ? 150 : 40) + (highRes ? 50 : 15);
      const mGrd = ctx.createRadialGradient(mx, my, 1, mx, my, mradius);
      mGrd.addColorStop(0, 'rgba(74, 69, 23, 0.55)'); // greenish moss
      mGrd.addColorStop(0.5, 'rgba(110, 89, 29, 0.3)');
      mGrd.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mGrd;
      ctx.beginPath();
      ctx.arc(mx, my, mradius, 0, Math.PI*2);
      ctx.fill();
    }

    // Scatter dry leaf silhouettes
    const leavesCount = highRes ? 350 : 70;
    const leafColors = ['#cc6600', '#aa3300', '#ddaa11', '#512d13'];
    for (let i = 0; i < leavesCount; i++) {
      const lx = Math.random() * size;
      const ly = Math.random() * size;
      const lsize = Math.random() * (highRes ? 12 : 5) + 3;
      const lcolor = leafColors[Math.floor(Math.random() * leafColors.length)];

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(Math.random() * Math.PI);
      ctx.fillStyle = lcolor;

      ctx.beginPath();
      ctx.moveTo(-lsize, 0);
      ctx.quadraticCurveTo(0, -lsize/2, lsize, 0);
      ctx.quadraticCurveTo(0, lsize/2, -lsize, 0);
      ctx.fill();

      ctx.restore();
    }

    // Superfine granular noise for photorealistic ground feel
    for (let i = 0; i < (highRes ? 2000 : 400); i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.05)';
      ctx.fillRect(Math.random() * size, Math.random() * size, highRes ? 2 : 1, highRes ? 2 : 1);
    }

    return canvas;
  }

  // 6. Window texture with glowing grid
  public static createWindowPane(lightsOn: boolean): HTMLCanvasElement {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    // Dark wood frame border
    ctx.fillStyle = '#261b11';
    ctx.fillRect(0, 0, size, size);

    // Outer margin for frames
    const f = 20;

    // Drawing panes
    const paneW = (size - f*3) / 2;
    const paneH = (size - f*3) / 2;

    const fillStyleGlaze = lightsOn 
      ? 'rgba(255, 175, 45, 0.95)' // glowing glowing golden warm window
      : 'rgba(35, 30, 45, 0.85)'; // cold reflections

    const panesPos = [
      {x: f, y: f},
      {x: f*2 + paneW, y: f},
      {x: f, y: f*2 + paneH},
      {x: f*2 + paneW, y: f*2 + paneH}
    ];

    panesPos.forEach(pos => {
      // Base window glare
      ctx.fillStyle = fillStyleGlaze;
      ctx.fillRect(pos.x, pos.y, paneW, paneH);

      if (lightsOn) {
        // Inner lighting bloom
        const rGrd = ctx.createRadialGradient(
          pos.x + paneW/2, pos.y + paneH/2, 1,
          pos.x + paneW/2, pos.y + paneH/2, paneW
        );
        rGrd.addColorStop(0, '#ffffff');
        rGrd.addColorStop(0.3, 'rgba(255, 210, 110, 0.95)');
        rGrd.addColorStop(1, 'rgba(210, 110, 20, 0.7)');
        ctx.fillStyle = rGrd;
        ctx.fillRect(pos.x, pos.y, paneW, paneH);
      } else {
        // Cold reflections
        const lGrd = ctx.createLinearGradient(pos.x, pos.y, pos.x + paneW, pos.y + paneH);
        lGrd.addColorStop(0, '#1c2230');
        lGrd.addColorStop(0.5, '#2e3a4e');
        lGrd.addColorStop(1, '#0e121a');
        ctx.fillStyle = lGrd;
        ctx.fillRect(pos.x, pos.y, paneW, paneH);
      }

      // Pane bevel frame inside
      ctx.strokeStyle = 'rgba(75, 55, 35, 0.9)';
      ctx.lineWidth = 4;
      ctx.strokeRect(pos.x, pos.y, paneW, paneH);
    });

    return canvas;
  }
}
