import { defineConfig } from 'vite'

export default defineConfig(({mode})=>({
  build:{
    // Keep the 3D renderer out of the initial site directory and map.
    rolldownOptions:{
      output: {
        codeSplitting:mode==='offline'?false:{groups:[
          {name:'three-core',test:/three\.core\.js/},
          {name:'three-webgl',test:/three\.module\.js/},
        ]}
      }
    }
  }
}))
