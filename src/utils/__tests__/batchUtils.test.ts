import { describe, it, expect } from 'vitest'
import { calculateBatches, loadBatchQuestions } from '../quizUtils'
import type { QuizQuestion, BatchInfo } from '../../types/quiz'

describe('calculateBatches', () => {
  it('should return empty array for 0 questions', () => {
    const result = calculateBatches(0)
    expect(result).toEqual([])
  })

  it('should create single batch for questions <= 50', () => {
    const result = calculateBatches(30)
    expect(result).toHaveLength(1)
    expect(result[0]).toEqual({
      batchNumber: 1,
      startIndex: 0,
      endIndex: 29,
      questionCount: 30,
      label: '1-30'
    })
  })

  it('should create single batch for exactly 50 questions', () => {
    const result = calculateBatches(50)
    expect(result).toHaveLength(1)
    expect(result[0]).toEqual({
      batchNumber: 1,
      startIndex: 0,
      endIndex: 49,
      questionCount: 50,
      label: '1-50'
    })
  })

  it('should create multiple batches for questions > 50', () => {
    const result = calculateBatches(120)
    expect(result).toHaveLength(3)
    
    // First batch: 1-50
    expect(result[0]).toEqual({
      batchNumber: 1,
      startIndex: 0,
      endIndex: 49,
      questionCount: 50,
      label: '1-50'
    })
    
    // Second batch: 51-100
    expect(result[1]).toEqual({
      batchNumber: 2,
      startIndex: 50,
      endIndex: 99,
      questionCount: 50,
      label: '51-100'
    })
    
    // Third batch: 101-120
    expect(result[2]).toEqual({
      batchNumber: 3,
      startIndex: 100,
      endIndex: 119,
      questionCount: 20,
      label: '101-120'
    })
  })

  it('should handle large question sets correctly', () => {
    const result = calculateBatches(270)
    expect(result).toHaveLength(6)
    
    // Check first batch
    expect(result[0]).toEqual({
      batchNumber: 1,
      startIndex: 0,
      endIndex: 49,
      questionCount: 50,
      label: '1-50'
    })
    
    // Check last batch (partial)
    expect(result[5]).toEqual({
      batchNumber: 6,
      startIndex: 250,
      endIndex: 269,
      questionCount: 20,
      label: '251-270'
    })
  })

  it('should handle edge case of 51 questions', () => {
    const result = calculateBatches(51)
    expect(result).toHaveLength(2)
    
    expect(result[0]).toEqual({
      batchNumber: 1,
      startIndex: 0,
      endIndex: 49,
      questionCount: 50,
      label: '1-50'
    })
    
    expect(result[1]).toEqual({
      batchNumber: 2,
      startIndex: 50,
      endIndex: 50,
      questionCount: 1,
      label: '51-51'
    })
  })

  it('should throw error for negative numbers', () => {
    expect(() => calculateBatches(-1)).toThrow('Total questions cannot be negative')
  })

  it('should throw error for non-integer numbers', () => {
    expect(() => calculateBatches(50.5)).toThrow('Total questions must be an integer')
  })

  it('should throw error for NaN', () => {
    expect(() => calculateBatches(NaN)).toThrow('Total questions must be a finite number')
  })
})

describe('loadBatchQuestions', () => {
  // Create sample questions for testing
  const createSampleQuestions = (count: number): QuizQuestion[] => {
    return Array.from({ length: count }, (_, i) => ({
      question: `Question ${i + 1}`,
      answers: {
        a: `Answer A for question ${i + 1}`,
        b: `Answer B for question ${i + 1}`,
        c: `Answer C for question ${i + 1}`,
        d: `Answer D for question ${i + 1}`
      },
      result: 'a' as const
    }))
  }

  it('should extract correct questions for first batch', () => {
    const allQuestions = createSampleQuestions(100)
    const batch: BatchInfo = {
      batchNumber: 1,
      startIndex: 0,
      endIndex: 49,
      questionCount: 50,
      label: '1-50'
    }

    const result = loadBatchQuestions(allQuestions, batch)
    
    expect(result).toHaveLength(50)
    expect(result[0].question).toBe('Question 1')
    expect(result[49].question).toBe('Question 50')
  })

  it('should extract correct questions for middle batch', () => {
    const allQuestions = createSampleQuestions(150)
    const batch: BatchInfo = {
      batchNumber: 2,
      startIndex: 50,
      endIndex: 99,
      questionCount: 50,
      label: '51-100'
    }

    const result = loadBatchQuestions(allQuestions, batch)
    
    expect(result).toHaveLength(50)
    expect(result[0].question).toBe('Question 51')
    expect(result[49].question).toBe('Question 100')
  })

  it('should extract correct questions for partial last batch', () => {
    const allQuestions = createSampleQuestions(120)
    const batch: BatchInfo = {
      batchNumber: 3,
      startIndex: 100,
      endIndex: 119,
      questionCount: 20,
      label: '101-120'
    }

    const result = loadBatchQuestions(allQuestions, batch)
    
    expect(result).toHaveLength(20)
    expect(result[0].question).toBe('Question 101')
    expect(result[19].question).toBe('Question 120')
  })

  it('should handle single question batch', () => {
    const allQuestions = createSampleQuestions(51)
    const batch: BatchInfo = {
      batchNumber: 2,
      startIndex: 50,
      endIndex: 50,
      questionCount: 1,
      label: '51-51'
    }

    const result = loadBatchQuestions(allQuestions, batch)
    
    expect(result).toHaveLength(1)
    expect(result[0].question).toBe('Question 51')
  })

  it('should throw error for non-array allQuestions', () => {
    const batch: BatchInfo = {
      batchNumber: 1,
      startIndex: 0,
      endIndex: 49,
      questionCount: 50,
      label: '1-50'
    }

    expect(() => loadBatchQuestions(null as any, batch)).toThrow('allQuestions must be an array')
    expect(() => loadBatchQuestions(undefined as any, batch)).toThrow('allQuestions must be an array')
    expect(() => loadBatchQuestions('not an array' as any, batch)).toThrow('allQuestions must be an array')
  })

  it('should throw error for invalid batch object', () => {
    const allQuestions = createSampleQuestions(100)

    expect(() => loadBatchQuestions(allQuestions, null as any)).toThrow('batch must be a valid BatchInfo object')
    expect(() => loadBatchQuestions(allQuestions, undefined as any)).toThrow('batch must be a valid BatchInfo object')
    expect(() => loadBatchQuestions(allQuestions, 'not an object' as any)).toThrow('batch must be a valid BatchInfo object')
  })

  it('should throw error for invalid startIndex', () => {
    const allQuestions = createSampleQuestions(100)
    
    const invalidBatch1: BatchInfo = {
      batchNumber: 1,
      startIndex: -1,
      endIndex: 49,
      questionCount: 50,
      label: '1-50'
    }

    const invalidBatch2: BatchInfo = {
      batchNumber: 1,
      startIndex: 1.5,
      endIndex: 49,
      questionCount: 50,
      label: '1-50'
    }

    expect(() => loadBatchQuestions(allQuestions, invalidBatch1)).toThrow('batch.startIndex must be a non-negative integer')
    expect(() => loadBatchQuestions(allQuestions, invalidBatch2)).toThrow('batch.startIndex must be a non-negative integer')
  })

  it('should throw error for invalid endIndex', () => {
    const allQuestions = createSampleQuestions(100)
    
    const invalidBatch1: BatchInfo = {
      batchNumber: 1,
      startIndex: 10,
      endIndex: 5, // endIndex < startIndex
      questionCount: 50,
      label: '1-50'
    }

    const invalidBatch2: BatchInfo = {
      batchNumber: 1,
      startIndex: 0,
      endIndex: 1.5,
      questionCount: 50,
      label: '1-50'
    }

    expect(() => loadBatchQuestions(allQuestions, invalidBatch1)).toThrow('batch.endIndex must be an integer >= batch.startIndex')
    expect(() => loadBatchQuestions(allQuestions, invalidBatch2)).toThrow('batch.endIndex must be an integer >= batch.startIndex')
  })

  it('should throw error when startIndex is beyond available questions', () => {
    const allQuestions = createSampleQuestions(50)
    const batch: BatchInfo = {
      batchNumber: 2,
      startIndex: 50, // Beyond array bounds (0-49)
      endIndex: 99,
      questionCount: 50,
      label: '51-100'
    }

    expect(() => loadBatchQuestions(allQuestions, batch)).toThrow('batch.startIndex (50) is beyond the available questions (50)')
  })

  it('should throw error when endIndex is beyond available questions', () => {
    const allQuestions = createSampleQuestions(50)
    const batch: BatchInfo = {
      batchNumber: 1,
      startIndex: 0,
      endIndex: 50, // Beyond array bounds (0-49)
      questionCount: 51,
      label: '1-51'
    }

    expect(() => loadBatchQuestions(allQuestions, batch)).toThrow('batch.endIndex (50) is beyond the available questions (50)')
  })
})

describe('Integration: calculateBatches + loadBatchQuestions', () => {
  it('should work together correctly for typical use case', () => {
    const allQuestions = Array.from({ length: 270 }, (_, i) => ({
      question: `Question ${i + 1}`,
      answers: {
        a: `Answer A for question ${i + 1}`,
        b: `Answer B for question ${i + 1}`,
        c: `Answer C for question ${i + 1}`,
        d: `Answer D for question ${i + 1}`
      },
      result: 'a' as const
    }))

    const batches = calculateBatches(270)
    expect(batches).toHaveLength(6)

    // Test loading each batch
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i]
      const batchQuestions = loadBatchQuestions(allQuestions, batch)
      
      expect(batchQuestions).toHaveLength(batch.questionCount)
      expect(batchQuestions[0].question).toBe(`Question ${batch.startIndex + 1}`)
      expect(batchQuestions[batchQuestions.length - 1].question).toBe(`Question ${batch.endIndex + 1}`)
    }
  })

  it('should handle edge case of exactly 50 questions', () => {
    const allQuestions = Array.from({ length: 50 }, (_, i) => ({
      question: `Question ${i + 1}`,
      answers: {
        a: `Answer A for question ${i + 1}`,
        b: `Answer B for question ${i + 1}`,
        c: `Answer C for question ${i + 1}`,
        d: `Answer D for question ${i + 1}`
      },
      result: 'a' as const
    }))

    const batches = calculateBatches(50)
    expect(batches).toHaveLength(1)

    const batchQuestions = loadBatchQuestions(allQuestions, batches[0])
    expect(batchQuestions).toHaveLength(50)
    expect(batchQuestions[0].question).toBe('Question 1')
    expect(batchQuestions[49].question).toBe('Question 50')
  })
})