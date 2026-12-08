import { describe, expect, it } from 'vitest'
import { boundaryValues,partitionBoundaryValues } from './boundaries'

it('covers all finite boundaries of all selected partitions, not just two business thresholds',()=>{
 const range={min:'7',max:'30',step:'1',includeMin:true,includeMax:true}
 expect(partitionBoundaryValues(range,2)).toEqual(['6','7','30','31'])
 expect(partitionBoundaryValues(range,3)).toEqual(['5','6','7','8','29','30','31','32'])
})
it('includes a feasible domain endpoint and excludes impossible neighbours for string lengths',()=>{
 expect(partitionBoundaryValues({min:'6',max:'15',step:'1',includeMin:true,includeMax:true},3,{min:'0'})).toEqual(['0','1','4','5','6','7','14','15','16','17'])
 expect(partitionBoundaryValues({min:'0.10',max:'0.30',step:'0.01',includeMin:false,includeMax:false},3)).toEqual(['0.09','0.10','0.11','0.12','0.28','0.29','0.30','0.31'])
})

describe('Анализ границ', () => {
  it('строит двухточечные границы включительного целого диапазона', () => {
    expect(boundaryValues({ min: '18', max: '65', step: '1', includeMin: true, includeMax: true }, 2))
      .toEqual(['17', '18', '65', '66'])
  })

  it('учитывает исключительные границы и дробную точность без IEEE 754', () => {
    expect(boundaryValues({ min: '0.10', max: '0.30', step: '0.01', includeMin: false, includeMax: false }, 3))
      .toEqual(['0.09', '0.10', '0.11', '0.29', '0.30', '0.31'])
  })

  it('удаляет пересечение соседних значений и отвергает несовместимый шаг', () => {
    expect(boundaryValues({ min: '1', max: '2', step: '1', includeMin: true, includeMax: true }, 3))
      .toEqual(['0', '1', '2', '3'])
    expect(() => boundaryValues({ min: '0.15', max: '1', step: '0.1', includeMin: true, includeMax: true }, 2)).toThrow()
  })
})
