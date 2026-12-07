const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [1, 'Name cannot be empty'],
      maxlength: [120, 'Name cannot exceed 120 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // Creates unique index on email
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email cannot exceed 254 characters'],
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: function () {
        return !this.googleId;
      },
      select: false, // Prevents passwordHash from being returned by default
    },
    googleId: {
      type: String,
      sparse: true,
      index: true,
    },
    avatar: {
      type: String,
      trim: true,
      maxlength: [2048, 'Avatar URL is too long'],
      match: [/^$|^https?:\/\/.+/i, 'Avatar must be a valid HTTP or HTTPS URL'],
      default: '',
    },
    tokenVersion: {
      type: Number,
      default: 0,
      select: false,
    },
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpires: {
      type: Date,
      select: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    targetRole: {
      type: String,
      trim: true,
      maxlength: [120, 'Target role cannot exceed 120 characters'],
      default: 'Software Development Engineer',
    },
    preferredLanguage: {
      type: String,
      trim: true,
      maxlength: [60, 'Preferred language cannot exceed 60 characters'],
      default: 'C++',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
      default: '',
    },
    leetcodeHandle: {
      type: String,
      trim: true,
      maxlength: [100, 'Handle cannot exceed 100 characters'],
      default: '',
    },
    codeforcesHandle: {
      type: String,
      trim: true,
      maxlength: [100, 'Handle cannot exceed 100 characters'],
      default: '',
    },
    githubHandle: {
      type: String,
      trim: true,
      maxlength: [100, 'Handle cannot exceed 100 characters'],
      default: '',
    },
    gfgHandle: {
      type: String,
      trim: true,
      maxlength: [100, 'Handle cannot exceed 100 characters'],
      default: '',
    },
    hackerrankHandle: {
      type: String,
      trim: true,
      maxlength: [100, 'Handle cannot exceed 100 characters'],
      default: '',
    },
    profileSync: {
      leetcode: {
        connectedAt: { type: Date, default: null },
        lastSyncedAt: { type: Date, default: null },
        lastError: { type: String, maxlength: 300, default: '' },
      },
      codeforces: {
        connectedAt: { type: Date, default: null },
        lastSyncedAt: { type: Date, default: null },
        lastError: { type: String, maxlength: 300, default: '' },
      },
    },
    dailyGoal: {
      type: Number,
      min: 1,
      max: 10,
      default: 2,
    },
    reviewPreset: {
      type: String,
      enum: ['balanced', 'aggressive', 'relaxed'],
      default: 'balanced',
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

// Ensure JSON serialization never exposes passwordHash or internal fields
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.passwordHash;
    delete ret.resetPasswordToken;
    delete ret.resetPasswordExpires;
    delete ret.__v;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);

module.exports = User;
