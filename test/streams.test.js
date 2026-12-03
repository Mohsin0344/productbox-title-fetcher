'use strict';

const { describeImplementation } = require('./helpers');
const { getTitles } = require('../bonus-streams');

describeImplementation('rxjs', getTitles);
