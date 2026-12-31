import * as THREE from 'three';

// Use the same three pools of colour and camera-relative key in all stadiums.
// Darken the grazing angles and add screen-printed dots inside the deep shadow.
export function comicFinish(skillHex, paintHex, pattern) {
  return new THREE.ShaderMaterial({
    vertexColors: true,
    uniforms: {
      energy: { value: 0 },
      signal: { value: new THREE.Color(skillHex) },
      base: { value: new THREE.Color(paintHex) },
      livery: { value: pattern === 'sprint' ? 1 : pattern === 'check' ? 2 : 0 },
    },
    vertexShader: `
      varying vec3 paint, n, view, local;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        paint = color;
        local = position;
        n = normalMatrix * normal;
        view = isOrthographic ? vec3(0.,0.,1.) : -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 paint, n, view, local;
      uniform float energy;
      uniform vec3 signal, base;
      uniform int livery;
      void main() {
        vec3 N = normalize(n);
        vec3 V = normalize(view);
        vec3 L = normalize(vec3(-.45, .76, .52));
        float d = dot(N, L);
        float facing = max(dot(N,V),0.);
        float mid = smoothstep(-.095,-.06,d);
        float lit = smoothstep(.49,.54,d);
        vec3 shade = mix(vec3(.24,.22,.34),vec3(.72,.71,.84), mid);
        shade = mix(shade,vec3(1.16,1.07,.97),lit);
        vec2 printUV = mat2(.8,-.6,.6,.8)*gl_FragCoord.xy / 5.;
        float dots = 1.-smoothstep(.13,.3,length(fract(printUV)-.5));
        vec3 coat = paint;
        // Project in joint space so motifs follow the plate through a stroke.
        // Fade to solid paint when a repeat gets smaller than a few screen pixels.
        vec2 uv = vec2(local.x+.65*local.z,local.y+.48*local.x)/.13;
        float aa = max(fwidth(uv.x), fwidth(uv.y));
        if(livery > 0 && distance(paint,base)<.002){
          float fade = 1.-smoothstep(.16,.48,aa);
          if(livery==1) {
            float stripe = abs(fract(uv.y*.59)-.5);
            float mask = 1.-smoothstep(.052,.064+aa*.22,abs(stripe-.12));
            coat = mix(paint,vec3(1.,.97,.84),mask*fade*.87);
          } else {
            float tile = sin(uv.x*6.283)*sin(uv.y*6.283);
            coat = mix(paint,vec3(.014,.026,.068),smoothstep(-.08,.08,tile)*fade*.64);
          }
        }
        vec3 rgb = coat*shade*(1.-.32*dots*(1.-mid));
        rgb += vec3(.48,.52,.57)*smoothstep(.965,.98,dot(N,normalize(L+V)));
        rgb += vec3(.14,.23,.32)*smoothstep(.62,.75,N.x)*smoothstep(.36,.65,N.y+.52);
        rgb = mix(vec3(.004,.008,.025),rgb,smoothstep(.11,.19,facing));
        rgb += signal * energy * (.06 + 1.6 * (1.-smoothstep(.15,.48,facing)));
        gl_FragColor = vec4(rgb,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// Reuse the shell buffers for a narrow external ink contour.
export function inkOutline() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: `
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * .006, 1.);
      }`,
    fragmentShader: `
      void main(){
        gl_FragColor = vec4(.004,.007,.019,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
