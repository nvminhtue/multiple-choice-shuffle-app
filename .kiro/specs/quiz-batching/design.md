# Design Document

## Overview

The quiz batching feature transforms the existing single-session quiz into a batch-based system where users can select and complete specific ranges of 50 questions. This design maintains the current quiz functionality while adding batch selection, preserving answer order, and providing batch-specific results.

## Architecture

### Current Architecture Analysis
- **QuizApp Component**: Main orchestrator handling quiz state and navigation
- **QuizState Interface**: Manages current question index, score, and completion status
- **loadSampleQuizData()**: Loads all 270 questions from JSON file
- **Answer Shuffling**: Currently implemented via `shuffleAnswers()` function

### New Architecture Components

#### 1. Batch Management Layer
- **BatchSelector Component**: New component for batch selection interface
- **Batch Calculation Logic**: Determines available batches based on total question count
- **Batch State Management**: Tracks current batch and batch-specific progress

#### 2. Modified Quiz State
- Enhanced QuizState to include batch information
- Batch-aware question indexing and progress tracking
- Batch-specific result calculation

#### 3. Updated Data Flow
```
Load All Questions → Calculate Batches → User Selects Batch → Load Batch Questions → Quiz Session → Batch Results
```

## Components and Interfaces

### New Types and Interfaces

```typescript
interface BatchInfo {
  batchNumber: number;
  startIndex: number;
  endIndex: number;
  questionCount: number;
  label: string; // e.g., "1-50", "251-270"
}

interface BatchState {
  availableBatches: BatchInfo[];
  selectedBatch: BatchInfo | null;
  batchQuestions: QuizQuestion[];
}

interface EnhancedQuizState extends QuizState {
  batchState: BatchState;
  isBatchSelected: boolean;
}
```

### Component Architecture

#### 1. BatchSelector Component
**Purpose**: Displays available batches and handles batch selection
**Props**:
- `batches: BatchInfo[]`
- `onBatchSelect: (batch: BatchInfo) => void`
- `totalQuestions: number`

**Responsibilities**:
- Render batch options in a grid or list format
- Show question ranges for each batch
- Handle batch selection and navigation

#### 2. Enhanced QuizApp Component
**Modified Responsibilities**:
- Manage batch state alongside existing quiz state
- Coordinate between batch selection and quiz session
- Handle batch-specific result display

#### 3. BatchResults Component
**Purpose**: Display results specific to completed batch
**Props**:
- `score: number`
- `batchInfo: BatchInfo`
- `onSelectNewBatch: () => void`
- `onRetryBatch: () => void`

### Modified Components

#### 1. QuizApp State Management
- Add batch state management
- Modify question loading to work with batch subsets
- Update progress calculation for batch-relative indexing

#### 2. ProgressIndicator Updates
- Show progress within current batch (1-50, not absolute position)
- Display batch information in progress indicator

#### 3. QuizComplete Component Enhancement
- Show batch-specific results format
- Provide options to select new batch or retry current batch

## Data Models

### Batch Calculation Logic

```typescript
function calculateBatches(totalQuestions: number): BatchInfo[] {
  const BATCH_SIZE = 50;
  const batches: BatchInfo[] = [];
  
  for (let i = 0; i < totalQuestions; i += BATCH_SIZE) {
    const startIndex = i;
    const endIndex = Math.min(i + BATCH_SIZE - 1, totalQuestions - 1);
    const questionCount = endIndex - startIndex + 1;
    
    batches.push({
      batchNumber: Math.floor(i / BATCH_SIZE) + 1,
      startIndex,
      endIndex,
      questionCount,
      label: `${startIndex + 1}-${endIndex + 1}`
    });
  }
  
  return batches;
}
```

### Question Loading Strategy

```typescript
function loadBatchQuestions(
  allQuestions: QuizQuestion[], 
  batch: BatchInfo
): QuizQuestion[] {
  return allQuestions.slice(batch.startIndex, batch.endIndex + 1);
}
```

### Answer Order Preservation
- Remove `shuffleAnswers()` function calls
- Maintain original answer order from JSON data
- Update QuestionCard component to display answers in original sequence

## Error Handling

### Batch Selection Errors
- Handle cases where batch calculation fails
- Validate batch selection before proceeding to quiz
- Provide fallback to full quiz if batching fails

### Data Loading Errors
- Maintain existing error handling for question loading
- Add specific error handling for batch question extraction
- Graceful degradation to single-session mode if needed

### State Management Errors
- Validate batch state consistency
- Handle edge cases like empty batches or invalid indices
- Provide clear error messages for batch-related issues

## Testing Strategy

### Unit Tests
1. **Batch Calculation Tests**
   - Test batch generation with various question counts
   - Verify correct batch boundaries and labels
   - Test edge cases (exactly 50, less than 50, large numbers)

2. **Question Loading Tests**
   - Test batch question extraction
   - Verify correct question ranges are loaded
   - Test boundary conditions

3. **State Management Tests**
   - Test batch state transitions
   - Verify quiz state updates correctly for batches
   - Test batch-specific progress calculations

### Integration Tests
1. **Batch Selection Flow**
   - Test complete batch selection to quiz completion flow
   - Verify correct question sequences within batches
   - Test batch result display

2. **Answer Order Tests**
   - Verify answers maintain original order
   - Test that same questions show same answer order across sessions

### Component Tests
1. **BatchSelector Component**
   - Test batch option rendering
   - Test batch selection interactions
   - Test responsive layout with different batch counts

2. **Enhanced QuizApp**
   - Test batch mode vs single mode behavior
   - Test state transitions between batch selection and quiz
   - Test batch-specific result handling

## Implementation Phases

### Phase 1: Core Batch Infrastructure
- Implement batch calculation logic
- Create BatchInfo types and interfaces
- Add batch state management to QuizApp

### Phase 2: Batch Selection UI
- Create BatchSelector component
- Implement batch selection flow
- Add batch-aware question loading

### Phase 3: Answer Order and Results
- Remove answer shuffling functionality
- Implement batch-specific results display
- Update progress indicators for batch-relative indexing

### Phase 4: Testing and Polish
- Implement comprehensive test suite
- Add error handling and edge case management
- Polish UI and user experience