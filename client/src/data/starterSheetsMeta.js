/**
 * Lightweight frontend metadata for curated starter sheets.
 * Mirrors server/src/data/starterSheets.js for instant zero-API landing & modal display.
 */
export const STARTER_SHEETS_META = [
  {
    id: 'blind-75',
    name: 'Blind 75 Core Essentials',
    tagline: 'Most-asked interview fundamentals',
    description:
      'High-frequency classics across Arrays, Intervals, Linked Lists, Trees, Graphs, Dynamic Programming, and Heaps.',
    count: 15,
    topics: ['Array', 'Dynamic Programming', 'Graph', 'Tree', 'Heap'],
    difficulties: { easy: 3, medium: 10, hard: 2 },
    previewTitles: ['Two Sum', 'Merge Intervals', 'Coin Change', 'Merge k Sorted Lists'],
  },
  {
    id: 'neetcode-patterns',
    name: 'NeetCode Pattern Essentials',
    tagline: 'Sliding window, pointers & recursion',
    description:
      'Reusable algorithmic patterns across Two Pointers, Sliding Window, Binary Search, Backtracking, and Trees.',
    count: 12,
    topics: ['Sliding Window', 'Two Pointers', 'Binary Search', 'Backtracking', 'Stack'],
    difficulties: { easy: 1, medium: 10, hard: 1 },
    previewTitles: [
      'Container With Most Water',
      'Koko Eating Bananas',
      'Subsets',
      'Trapping Rain Water',
    ],
  },
  {
    id: 'striver-dp-graphs',
    name: 'Striver DP & Graph Mastery',
    tagline: 'Conquer high-friction interview topics',
    description:
      'Focused Dynamic Programming and Graph traversal drills targeting common bottlenecks in technical rounds.',
    count: 12,
    topics: ['Dynamic Programming', 'Graph', 'BFS', 'Topological Sort', 'Shortest Path'],
    difficulties: { easy: 1, medium: 10, hard: 1 },
    previewTitles: ['Climbing Stairs', 'Edit Distance', 'Course Schedule II', 'Word Ladder'],
  },
];
