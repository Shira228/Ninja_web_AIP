
const mongoose = require('mongoose');

const goalSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500,
    default: ''
  },
  direction: {
    type: String,
    enum: ['Физическая подготовка', 'Наблюдательность', 'Ориентирование', 'Исторические знания', 'Дисциплина', 'Другое'],
    default: 'Другое'
  },
  status: {
    type: String,
    enum: ['active', 'completed'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  completedAt: Date
});

const sessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  direction: {
    type: String,
    default: 'Другое'
  },
  durationMinutes: {
    type: Number,
    min: 1,
    max: 1440,
    default: 15
  },
  notes: {
    type: String,
    maxlength: 1000,
    default: ''
  },
  completedAt: {
    type: Date,
    default: Date.now
  }
});

const noteSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  content: {
    type: String,
    required: true,
    maxlength: 3000
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = {
  TrainingGoal: mongoose.models.TrainingGoal ||
    mongoose.model('TrainingGoal', goalSchema),

  TrainingSession: mongoose.models.TrainingSession ||
    mongoose.model('TrainingSession', sessionSchema),

  TrainingNote: mongoose.models.TrainingNote ||
    mongoose.model('TrainingNote', noteSchema)
};
