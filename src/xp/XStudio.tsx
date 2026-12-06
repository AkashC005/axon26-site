// Renders one prototype at a fixed scroll progress for the still frames: /xs/:id/:p/:size
import { useParams } from 'react-router-dom'
import { StillCanvas } from './kit'
import { PROTOS } from './protos'

export default function XStudio() {
  const { id = 'a', p = '0', size = 'd' } = useParams()
  ;(window as unknown as { __studio: boolean }).__studio = true
  const def = PROTOS[id]
  const [w, h] = size === 'm' ? [900, 1800] : [1920, 1080]
  return <div style={{ background: '#000' }}><StillCanvas scene={def.scene} p={+p} w={w} h={h} alpha={def.alpha} camera={def.camera} /></div>
}
