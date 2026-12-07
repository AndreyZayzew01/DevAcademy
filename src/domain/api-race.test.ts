import {it,expect} from 'vitest'
import {simulateRace} from './api-race'
it('shows a deterministic stale-write schedule and version guarded rejection',()=>{expect(simulateRace(false)).toMatchObject({invariant:false,committed:2,finalBalance:20,expectedBalance:-60});expect(simulateRace(true)).toMatchObject({invariant:true,committed:1,finalBalance:20,expectedBalance:20})})
