const express = require('express');
const router = express.Router();
const { authMiddleware } = require('./auth');

// Import problem data (you can move this to database later)
// Note: Using a simple mock data structure since ES6 modules can't be directly required
const faProblems = [
  {
    id: 'fa-001',
    title: 'Only 0s Language',
    description: 'Design a Finite Automaton (FA) that accepts strings over the alphabet {0, 1} that contain only 0\'s (no 1\'s allowed).',
    type: 'DFA',
    difficulty: 'Easy',
    status: 'unsolved',
    alphabet: ['0', '1'],
    examples: [
      { input: '000', expected: true, output: 'Accept' },
      { input: '0101', expected: false, output: 'Reject' },
      { input: '0', expected: true, output: 'Accept' }
    ],
    testCases: [
      { input: '', expected: true, description: 'Empty string ε' },
      { input: '0', expected: true, description: 'Single 0' },
      { input: '00', expected: true, description: 'Two 0s' },
      { input: '000', expected: true, description: 'Three 0s' },
      { input: '1', expected: false, description: 'Single 1' },
      { input: '01', expected: false, description: '0 then 1' },
      { input: '10', expected: false, description: '1 then 0' },
      { input: '101', expected: false, description: '1-0-1' },
      { input: '0000', expected: true, description: 'Four 0s' },
      { input: '1111', expected: false, description: 'Only 1s' }
    ]
  }
];

const mcqQuizzes = [];

// GET /api/problems - Get all problems
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { type, difficulty, status } = req.query;

    let problems = [...faProblems];
    let quizzes = [...mcqQuizzes];

    // Filter by type
    if (type === 'fa') {
      quizzes = [];
    } else if (type === 'mcq') {
      problems = [];
    }

    // Filter by difficulty
    if (difficulty && difficulty !== 'all') {
      problems = problems.filter(p => p.difficulty === difficulty);
      quizzes = quizzes.filter(q => q.difficulty === difficulty);
    }

    // Merge and add type info
    const allProblems = [
      ...problems.map(p => ({ ...p, type: 'fa' })),
      ...quizzes.map(q => ({ ...q, type: 'mcq' }))
    ];

    res.json({
      success: true,
      problems: allProblems,
      count: allProblems.length,
    });
  } catch (error) {
    console.error('Get problems error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching problems' 
    });
  }
});

// GET /api/problems/:id - Get specific problem
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    const problem = faProblems.find(p => p.id === id) || 
                   mcqQuizzes.find(q => q.id === id);

    if (!problem) {
      return res.status(404).json({ 
        success: false, 
        message: 'Problem not found' 
      });
    }

    res.json({
      success: true,
      problem,
    });
  } catch (error) {
    console.error('Get problem error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching problem' 
    });
  }
});

module.exports = router;

