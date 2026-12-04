/**
 * Curated Starter Problem Packs for zero-friction onboarding.
 * All links use canonical public problem URLs matching the Problem Mongoose schema.
 */
const STARTER_SHEETS = [
  {
    id: 'blind-75',
    name: 'Blind 75 Core Essentials',
    tagline: 'Most-asked interview fundamentals',
    description:
      'High-frequency problems spanning Arrays, Intervals, Linked Lists, Trees, Graphs, Dynamic Programming, and Heaps.',
    problems: [
      {
        title: 'Two Sum',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/two-sum/',
        topics: ['Array', 'Hash Table'],
        difficulty: 'easy',
      },
      {
        title: 'Best Time to Buy and Sell Stock',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/best-time-to-buy-and-sell-stock/',
        topics: ['Array', 'Greedy'],
        difficulty: 'easy',
      },
      {
        title: 'Valid Parentheses',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/valid-parentheses/',
        topics: ['String', 'Stack'],
        difficulty: 'easy',
      },
      {
        title: 'Maximum Subarray',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/maximum-subarray/',
        topics: ['Array', 'Dynamic Programming'],
        difficulty: 'medium',
      },
      {
        title: '3Sum',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/3sum/',
        topics: ['Array', 'Two Pointers'],
        difficulty: 'medium',
      },
      {
        title: 'Merge Intervals',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/merge-intervals/',
        topics: ['Array', 'Intervals'],
        difficulty: 'medium',
      },
      {
        title: 'Product of Array Except Self',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/product-of-array-except-self/',
        topics: ['Array', 'Prefix Sum'],
        difficulty: 'medium',
      },
      {
        title: 'Longest Substring Without Repeating Characters',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/',
        topics: ['String', 'Sliding Window', 'Hash Table'],
        difficulty: 'medium',
      },
      {
        title: 'Validate Binary Search Tree',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/validate-binary-search-tree/',
        topics: ['Tree', 'DFS'],
        difficulty: 'medium',
      },
      {
        title: 'Number of Islands',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/number-of-islands/',
        topics: ['Graph', 'BFS', 'DFS'],
        difficulty: 'medium',
      },
      {
        title: 'Course Schedule',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/course-schedule/',
        topics: ['Graph', 'Topological Sort'],
        difficulty: 'medium',
      },
      {
        title: 'Coin Change',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/coin-change/',
        topics: ['Dynamic Programming'],
        difficulty: 'medium',
      },
      {
        title: 'Longest Increasing Subsequence',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/longest-increasing-subsequence/',
        topics: ['Dynamic Programming', 'Binary Search'],
        difficulty: 'medium',
      },
      {
        title: 'Merge k Sorted Lists',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/merge-k-sorted-lists/',
        topics: ['Linked List', 'Heap'],
        difficulty: 'hard',
      },
      {
        title: 'Find Median from Data Stream',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/find-median-from-data-stream/',
        topics: ['Heap', 'Design'],
        difficulty: 'hard',
      },
    ],
  },
  {
    id: 'neetcode-patterns',
    name: 'NeetCode Pattern Essentials',
    tagline: 'Sliding window, pointers & recursion',
    description:
      'Reusable algorithmic patterns designed to build intuition across Two Pointers, Sliding Window, Binary Search, Backtracking, and Trees.',
    problems: [
      {
        title: 'Valid Anagram',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/valid-anagram/',
        topics: ['String', 'Hash Table'],
        difficulty: 'easy',
      },
      {
        title: 'Group Anagrams',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/group-anagrams/',
        topics: ['String', 'Hash Table'],
        difficulty: 'medium',
      },
      {
        title: 'Top K Frequent Elements',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/top-k-frequent-elements/',
        topics: ['Array', 'Heap', 'Hash Table'],
        difficulty: 'medium',
      },
      {
        title: 'Container With Most Water',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/container-with-most-water/',
        topics: ['Array', 'Two Pointers'],
        difficulty: 'medium',
      },
      {
        title: 'Longest Repeating Character Replacement',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/longest-repeating-character-replacement/',
        topics: ['String', 'Sliding Window'],
        difficulty: 'medium',
      },
      {
        title: 'Search in Rotated Sorted Array',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/search-in-rotated-sorted-array/',
        topics: ['Array', 'Binary Search'],
        difficulty: 'medium',
      },
      {
        title: 'Koko Eating Bananas',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/koko-eating-bananas/',
        topics: ['Array', 'Binary Search'],
        difficulty: 'medium',
      },
      {
        title: 'Daily Temperatures',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/daily-temperatures/',
        topics: ['Array', 'Stack', 'Monotonic Stack'],
        difficulty: 'medium',
      },
      {
        title: 'Subsets',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/subsets/',
        topics: ['Array', 'Backtracking'],
        difficulty: 'medium',
      },
      {
        title: 'Combination Sum',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/combination-sum/',
        topics: ['Array', 'Backtracking'],
        difficulty: 'medium',
      },
      {
        title: 'Binary Tree Level Order Traversal',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/binary-tree-level-order-traversal/',
        topics: ['Tree', 'BFS'],
        difficulty: 'medium',
      },
      {
        title: 'Trapping Rain Water',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/trapping-rain-water/',
        topics: ['Array', 'Two Pointers', 'Stack'],
        difficulty: 'hard',
      },
    ],
  },
  {
    id: 'striver-dp-graphs',
    name: 'Striver DP & Graph Mastery',
    tagline: 'Conquer high-friction interview topics',
    description:
      'Step-by-step Dynamic Programming and Graph traversal drills targeting common weak spots in technical rounds.',
    problems: [
      {
        title: 'Climbing Stairs',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/climbing-stairs/',
        topics: ['Dynamic Programming'],
        difficulty: 'easy',
      },
      {
        title: 'House Robber',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/house-robber/',
        topics: ['Array', 'Dynamic Programming'],
        difficulty: 'medium',
      },
      {
        title: 'Unique Paths',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/unique-paths/',
        topics: ['Dynamic Programming', 'Matrix'],
        difficulty: 'medium',
      },
      {
        title: 'Partition Equal Subset Sum',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/partition-equal-subset-sum/',
        topics: ['Array', 'Dynamic Programming'],
        difficulty: 'medium',
      },
      {
        title: 'Longest Common Subsequence',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/longest-common-subsequence/',
        topics: ['String', 'Dynamic Programming'],
        difficulty: 'medium',
      },
      {
        title: 'Edit Distance',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/edit-distance/',
        topics: ['String', 'Dynamic Programming'],
        difficulty: 'medium',
      },
      {
        title: 'Rotting Oranges',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/rotting-oranges/',
        topics: ['Graph', 'BFS', 'Matrix'],
        difficulty: 'medium',
      },
      {
        title: 'Course Schedule II',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/course-schedule-ii/',
        topics: ['Graph', 'Topological Sort'],
        difficulty: 'medium',
      },
      {
        title: 'Network Delay Time',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/network-delay-time/',
        topics: ['Graph', 'Shortest Path', 'Heap'],
        difficulty: 'medium',
      },
      {
        title: '0/1 Knapsack Problem',
        platform: 'gfg',
        link: 'https://www.geeksforgeeks.org/problems/0-1-knapsack-problem0945/1',
        topics: ['Dynamic Programming'],
        difficulty: 'medium',
      },
      {
        title: 'Shortest Path in Binary Matrix',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/shortest-path-in-binary-matrix/',
        topics: ['Graph', 'BFS', 'Matrix'],
        difficulty: 'medium',
      },
      {
        title: 'Word Ladder',
        platform: 'leetcode',
        link: 'https://leetcode.com/problems/word-ladder/',
        topics: ['Graph', 'BFS', 'String'],
        difficulty: 'hard',
      },
    ],
  },
];

function summarizeStarterSheets() {
  return STARTER_SHEETS.map((sheet) => {
    const topicSet = new Set();
    const difficulties = { easy: 0, medium: 0, hard: 0 };
    sheet.problems.forEach((p) => {
      if (Array.isArray(p.topics)) p.topics.forEach((t) => topicSet.add(t));
      if (difficulties[p.difficulty] !== undefined) difficulties[p.difficulty] += 1;
    });
    return {
      id: sheet.id,
      name: sheet.name,
      tagline: sheet.tagline,
      description: sheet.description,
      count: sheet.problems.length,
      topics: Array.from(topicSet),
      difficulties,
      previewTitles: sheet.problems.slice(0, 4).map((p) => p.title),
    };
  });
}

function getStarterSheetById(sheetId) {
  if (!sheetId || typeof sheetId !== 'string') return null;
  return STARTER_SHEETS.find((s) => s.id === sheetId.trim().toLowerCase()) || null;
}

module.exports = {
  STARTER_SHEETS,
  summarizeStarterSheets,
  getStarterSheetById,
};
