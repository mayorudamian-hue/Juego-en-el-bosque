import { PhysicsObject } from '../types';

// Precise lightweight vector helpers for physics math
export class PhysicsSim {
  // Height evaluation of the landscape at any coordinates
  public static getTerrainHeight(x: number, z: number): number {
    // Elegant hills and pathways. Keep x=0, z=0 relatively smooth for the house foundation!
    const distFromOrigin = Math.sqrt(x * x + z * z);
    const flattenFactor = Math.min(1.0, distFromOrigin / 12); // Smooth foundation near origin

    const fineHills = Math.sin(x * 0.15) * Math.cos(z * 0.15) * 1.2;
    const broadHills = Math.sin(x * 0.04) * Math.cos(z * 0.03) * 3.0;
    
    let baseHeight = (fineHills + broadHills) * flattenFactor;

    // Sculpt a river valley spanning east-west around z = 5 (center at 5, width 7 meters)
    const riverCenter = 5.0;
    const riverWidth = 7.0;
    const distToRiver = Math.abs(z - riverCenter);

    if (distToRiver < riverWidth / 2) {
      // Smooth bell curve transition to lower height
      const t = distToRiver / (riverWidth / 2); // 0 at center, 1 at edge
      const smoothFactor = Math.cos(t * Math.PI / 2); // 1 at center, 0 at edge
      // Center of the riverbed is -2.4 meters deep
      baseHeight = baseHeight * (1.0 - smoothFactor) + (-2.4) * smoothFactor;
    }

    return baseHeight;
  }

  // Return the height of any surface (terrain or bridge deck)
  public static getSurfaceHeight(x: number, z: number): number {
    const terrainH = this.getTerrainHeight(x, z);

    // Wooden Bridge boundaries: x is between -1.6 and 1.6, z is between 1.9 and 8.1
    if (x >= -1.6 && x <= 1.6 && z >= 1.9 && z <= 8.1) {
      // Arched bridge height calculation
      const t = (z - 5.0) / 3.1; // z goes from 1.9 (-1) to 8.1 (+1)
      const archFactor = 1.0 - t * t; // 1.0 at center, 0.0 at ends
      const bridgeH = -0.15 + 0.65 * archFactor; 
      
      // Smoothly blend and sit on top of the riverbanks
      return Math.max(terrainH, bridgeH);
    }

    return terrainH;
  }

  // Calculate the terrain surface normal vector at any position
  public static getTerrainNormal(x: number, z: number): [number, number, number] {
    const eps = 0.05;
    const hL = this.getTerrainHeight(x - eps, z);
    const hR = this.getTerrainHeight(x + eps, z);
    const hD = this.getTerrainHeight(x, z - eps);
    const hU = this.getTerrainHeight(x, z + eps);
    
    // Normal is normalized cross product of tangent vectors
    const dx = (hR - hL) / (2 * eps);
    const dz = (hU - hD) / (2 * eps);
    
    const len = Math.sqrt(dx * dx + 1 + dz * dz);
    return [-dx / len, 1 / len, -dz / len];
  }

  // Calculate the surface normal vector at any position (including bridge deck angle)
  public static getSurfaceNormal(x: number, z: number): [number, number, number] {
    const eps = 0.05;
    const hL = this.getSurfaceHeight(x - eps, z);
    const hR = this.getSurfaceHeight(x + eps, z);
    const hD = this.getSurfaceHeight(x, z - eps);
    const hU = this.getSurfaceHeight(x, z + eps);
    
    const dx = (hR - hL) / (2 * eps);
    const dz = (hU - hD) / (2 * eps);
    
    const len = Math.sqrt(dx * dx + 1 + dz * dz);
    return [-dx / len, 1 / len, -dz / len];
  }

  // Update loop for all dynamic physical elements
  public static step(
    objects: PhysicsObject[],
    dt: number,
    gravity: number,
    bounciness: number,
    houseBox: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number },
    trees: Array<{ x: number; z: number; radius: number }>
  ): PhysicsObject[] {
    const updated = objects.map(obj => {
      // Create mutable clones
      let px = obj.position[0];
      let py = obj.position[1];
      let pz = obj.position[2];

      let vx = obj.velocity[0];
      let vy = obj.velocity[1];
      let vz = obj.velocity[2];

      // 1. Apply gravity (acceleration over time)
      vy += gravity * dt;

      // Apply simple air resistance/friction
      vx *= 0.995;
      vy *= 0.995;
      vz *= 0.995;

      // 2. Euler integration
      px += vx * dt;
      py += vy * dt;
      pz += vz * dt;

      // 3. Terrain collision
      const terrainH = this.getSurfaceHeight(px, pz);
      if (py - obj.radius <= terrainH) {
        py = terrainH + obj.radius; // Snap to ground surface
        
        const normal = this.getSurfaceNormal(px, pz);
        const [nx, ny, nz] = normal;

        // Dot product of velocity and surface normal
        const dot = vx * nx + vy * ny + vz * nz;

        if (dot < 0) {
          // Reflection vector with elastic bounciness coefficient
          const impulseFactor = -(1 + bounciness);
          vx += impulseFactor * dot * nx;
          vy += impulseFactor * dot * ny;
          vz += impulseFactor * dot * nz;

          // Slide friction if on ground
          vx *= 0.85;
          vz *= 0.85;
        }
      }

      // 4. House Box Collision (AABB)
      const hMargin = obj.radius;
      if (
        px + hMargin > houseBox.minX && px - hMargin < houseBox.maxX &&
        py + hMargin > houseBox.minY && py - hMargin < houseBox.maxY &&
        pz + hMargin > houseBox.minZ && pz - hMargin < houseBox.maxZ
      ) {
        // Calculate penetration depths along all 3 axes
        const penX1 = Math.abs(px + hMargin - houseBox.minX);
        const penX2 = Math.abs(houseBox.maxX - (px - hMargin));
        const penY1 = Math.abs(py + hMargin - houseBox.minY);
        const penY2 = Math.abs(houseBox.maxY - (py - hMargin));
        const penZ1 = Math.abs(pz + hMargin - houseBox.minZ);
        const penZ2 = Math.abs(houseBox.maxZ - (pz - hMargin));

        const minPen = Math.min(penX1, penX2, penY1, penY2, penZ1, penZ2);

        // Reflect velocity and push out along the axis of minimum penetration
        if (minPen === penX1) {
          px = houseBox.minX - hMargin;
          vx = -Math.abs(vx) * bounciness;
        } else if (minPen === penX2) {
          px = houseBox.maxX + hMargin;
          vx = Math.abs(vx) * bounciness;
        } else if (minPen === penY1) {
          py = houseBox.minY - hMargin;
          vy = -Math.abs(vy) * bounciness;
        } else if (minPen === penY2) {
          py = houseBox.maxY + hMargin;
          vy = Math.abs(vy) * bounciness;
        } else if (minPen === penZ1) {
          pz = houseBox.minZ - hMargin;
          vz = -Math.abs(vz) * bounciness;
        } else if (minPen === penZ2) {
          pz = houseBox.maxZ + hMargin;
          vz = Math.abs(vz) * bounciness;
        }
      }

      // 5. Tree Trunks Collisions (Cylindrical)
      for (const tree of trees) {
        const dx = px - tree.x;
        const dz = pz - tree.z;
        const distSq = dx * dx + dz * dz;
        const minDist = tree.radius + obj.radius;
        const minDistSq = minDist * minDist;

        // Skip height check block if sphere is flying way above tree trunk
        const treeTop = 10; 
        if (distSq < minDistSq && py < treeTop) {
          const dist = Math.sqrt(distSq);
          const pushX = dx / dist;
          const pushZ = dz / dist;

          // Push outer
          px = tree.x + pushX * minDist;

          // Reflect horizontal velocity
          const hDot = vx * pushX + vz * pushZ;
          if (hDot < 0) {
            vx += -(1 + bounciness) * hDot * pushX;
            vz += -(1 + bounciness) * hDot * pushZ;
          }
        }
      }

      // 6. Map boundaries check (contain in forest arena)
      const maxRange = 45;
      const arenaDistSq = px * px + pz * pz;
      if (arenaDistSq > maxRange * maxRange) {
        const arenaDist = Math.sqrt(arenaDistSq);
        px = (px / arenaDist) * maxRange;
        pz = (pz / arenaDist) * maxRange;
        vx = -vx * bounciness;
        vz = -vz * bounciness;
      }

      return {
        ...obj,
        position: [px, py, pz] as [number, number, number],
        velocity: [vx, vy, vz] as [number, number, number]
      } as PhysicsObject;
    });

    // 7. Sphere-sphere dynamic collision interaction
    for (let i = 0; i < updated.length; i++) {
      for (let j = i + 1; j < updated.length; j++) {
        const o1 = updated[i];
        const o2 = updated[j];

        const dx = o2.position[0] - o1.position[0];
        const dy = o2.position[1] - o1.position[1];
        const dz = o2.position[2] - o1.position[2];

        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const minDist = o1.radius + o2.radius;

        if (dist < minDist) {
          // Normalized direction vector
          const nx = dx / dist;
          const ny = dy / dist;
          const nz = dz / dist;

          // Move spheres apart equally (depenetrate)
          const overlap = minDist - dist;
          const correctionFactor = 0.5; // push equally
          
          o1.position[0] -= nx * overlap * correctionFactor;
          o1.position[1] -= ny * overlap * correctionFactor;
          o1.position[2] -= nz * overlap * correctionFactor;

          o2.position[0] += nx * overlap * correctionFactor;
          o2.position[1] += ny * overlap * correctionFactor;
          o2.position[2] += nz * overlap * correctionFactor;

          // Relative velocity vector
          const rvx = o2.velocity[0] - o1.velocity[0];
          const rvy = o2.velocity[1] - o1.velocity[1];
          const rvz = o2.velocity[2] - o1.velocity[2];

          // Calculate relative velocity in normal direction
          const velNormalNorm = rvx * nx + rvy * ny + rvz * nz;

          // Resolve impulse iff moving towards each other
          if (velNormalNorm < 0) {
            const combinedMass = o1.mass + o2.mass;
            const impulse = (-(1 + bounciness) * velNormalNorm) / (1/o1.mass + 1/o2.mass);

            // Apply impulse along normals
            o1.velocity[0] -= (impulse / o1.mass) * nx;
            o1.velocity[1] -= (impulse / o1.mass) * ny;
            o1.velocity[2] -= (impulse / o1.mass) * nz;

            o2.velocity[0] += (impulse / o2.mass) * nx;
            o2.velocity[1] += (impulse / o2.mass) * ny;
            o2.velocity[2] += (impulse / o2.mass) * nz;
          }
        }
      }
    }

    return updated;
  }

  // Slide-and-glide physics solver to keep the user character walking smoothly within the world boundaries
  public static simulateWalker(
    pos: [number, number, number],
    keysPressed: Record<string, boolean>,
    cameraYaw: number,
    dt: number,
    speed: number,
    houseBox: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number },
    trees: Array<{ x: number; z: number; radius: number }>
  ): [number, number, number] {
    let px = pos[0];
    let py = pos[1];
    let pz = pos[2];

    let moveX = 0;
    let moveZ = 0;

    // Movement vectors relative to looking angle
    const cosY = Math.cos(cameraYaw);
    const sinY = Math.sin(cameraYaw);

    if (keysPressed['w'] || keysPressed['arrowup']) {
      moveX += sinY;
      moveZ += cosY;
    }
    if (keysPressed['s'] || keysPressed['arrowdown']) {
      moveX -= sinY;
      moveZ -= cosY;
    }
    if (keysPressed['a'] || keysPressed['arrowleft']) {
      moveX += cosY;
      moveZ -= sinY;
    }
    if (keysPressed['d'] || keysPressed['arrowright']) {
      moveX -= cosY;
      moveZ += sinY;
    }

    // Normalize movement vector
    const moveLen = Math.sqrt(moveX * moveX + moveZ * moveZ);
    if (moveLen > 0) {
      px += (moveX / moveLen) * speed * dt;
      pz += (moveZ / moveLen) * speed * dt;
    }

    // Collide with house wall bounds (with slightly bigger player virtual radius = 0.8)
    const playerRadius = 0.8;
    
    // Simple AABB pushout
    if (
      px + playerRadius > houseBox.minX && px - playerRadius < houseBox.maxX &&
      pz + playerRadius > houseBox.minZ && pz - playerRadius < houseBox.maxZ
    ) {
      // Find shortest pushout direction
      const penX1 = Math.abs(px + playerRadius - houseBox.minX);
      const penX2 = Math.abs(houseBox.maxX - (px - playerRadius));
      const penZ1 = Math.abs(pz + playerRadius - houseBox.minZ);
      const penZ2 = Math.abs(houseBox.maxZ - (pz - playerRadius));
      const minPen = Math.min(penX1, penX2, penZ1, penZ2);

      if (minPen === penX1) px = houseBox.minX - playerRadius;
      else if (minPen === penX2) px = houseBox.maxX + playerRadius;
      else if (minPen === penZ1) pz = houseBox.minZ - playerRadius;
      else pz = houseBox.maxZ + playerRadius;
    }

    // Collide with tree trunks
    for (const tree of trees) {
      const dx = px - tree.x;
      const dz = pz - tree.z;
      const distSq = dx * dx + dz * dz;
      const minDist = tree.radius + playerRadius;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        px = tree.x + (dx / dist) * minDist;
        pz = tree.z + (dz / dist) * minDist;
      }
    }

    // Boundary containment
    const bound = 45;
    const pathDist = Math.sqrt(px * px + pz * pz);
    if (pathDist > bound) {
      px = (px / pathDist) * bound;
      pz = (pz / pathDist) * bound;
    }

    // Snug to ground height with smooth walking step interpolations
    const terrainHeight = this.getSurfaceHeight(px, pz);
    py = py * 0.8 + (terrainHeight + 1.7) * 0.2; // 1.7m eye-level offset

    return [px, py, pz];
  }
}
