import { useEffect, useState } from 'react';
import { ArrowRight, Check, RotateCcw, Trophy, X } from 'lucide-react';
import { Badge } from '../components/arc/badge/badge';
import { Button } from '../components/arc/button/button';
import { PageHeader, PokemonArtwork } from '../components/ui.jsx';
import { usePageTitle } from '../hooks.js';
import { formatId, formatName, getSampleCatalogue, QUIZ_ROUNDS } from '../pokemon.js';

const SAMPLE = getSampleCatalogue();
const BEST_KEY = 'pokedex.quiz.best';

function shuffle(items) {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }
  return next;
}

function buildQuiz() {
  const targets = shuffle(SAMPLE).slice(0, Math.min(QUIZ_ROUNDS, SAMPLE.length));
  return targets.map((target) => ({
    target,
    options: shuffle([
      target,
      ...shuffle(SAMPLE.filter((pokemon) => pokemon.id !== target.id)).slice(0, 3),
    ]),
  }));
}

function readBestScore() {
  try {
    const value = Number(localStorage.getItem(BEST_KEY));
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

export default function QuizPage() {
  usePageTitle('Quiz');

  const [questions, setQuestions] = useState(buildQuiz);
  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [finished, setFinished] = useState(false);
  const [bestScore, setBestScore] = useState(readBestScore);

  const question = questions[index];
  const answered = selectedId !== null;
  const isCorrect = answered && selectedId === question?.target.id;
  const total = questions.length;
  const progress = total ? Math.round(((index + (answered ? 1 : 0)) / total) * 100) : 0;

  useEffect(() => {
    if (!finished) return;
    const nextBest = Math.max(bestScore, score);
    if (nextBest !== bestScore) {
      setBestScore(nextBest);
      try {
        localStorage.setItem(BEST_KEY, String(nextBest));
      } catch {
        // A blocked storage API only means the best score lasts for this tab.
      }
    }
  }, [finished, score, bestScore]);

  function selectOption(id) {
    if (answered) return;
    setSelectedId(id);
    if (id === question.target.id) {
      setScore(score + 1);
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((current) => Math.max(current, nextStreak));
    } else {
      setStreak(0);
    }
  }

  function goNext() {
    if (!answered) return;
    if (index + 1 >= total) {
      setFinished(true);
      return;
    }
    setIndex(index + 1);
    setSelectedId(null);
  }

  function restart() {
    setQuestions(buildQuiz());
    setIndex(0);
    setSelectedId(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setFinished(false);
  }

  // Number keys pick an answer; Enter advances once the answer is revealed.
  useEffect(() => {
    if (finished) return undefined;
    function handleKeyDown(event) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (!answered && /^[1-4]$/.test(event.key)) {
        const option = question.options[Number(event.key) - 1];
        if (option) {
          event.preventDefault();
          selectOption(option.id);
        }
      } else if (answered && event.key === 'Enter') {
        const target = event.target;
        const button = target instanceof Element ? target.closest('button') : null;
        if (!button || button.disabled) {
          event.preventDefault();
          goNext();
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const accuracy = total ? Math.round((score / total) * 100) : 0;
  const resultTitle = score === total
    ? 'Perfect run.'
    : score >= total - 2
      ? 'Excellent recall.'
      : score >= Math.ceil(total / 2)
        ? 'Nice work.'
        : 'Keep training.';
  const resultCopy = score === total
    ? 'Every silhouette was an easy call. Try again for a new set of eight.'
    : 'Every round is drawn from the 25 classroom Pokémon, so a replay is a fresh mix.';

  return (
    <div className="container">
      <div className="quiz-shell">
        <PageHeader
          title="Who's that Pokémon?"
          description="Eight silhouettes, four choices each. Pick the right Pokémon, build a streak, and see how well you know the classroom sample."
          actions={(
            <Badge
              size="md"
              pill
              tone={bestScore ? 'info' : 'neutral'}
              icon={<Trophy size={12} strokeWidth={1.75} />}
            >
              {bestScore ? 'Best ' + bestScore + ' / ' + total : 'No best score yet'}
            </Badge>
          )}
        />

        {finished ? (
          <section className="quiz-results" aria-live="polite">
            <div className="quiz-results-icon" aria-hidden="true"><Trophy size={26} strokeWidth={1.75} /></div>
            <h2>{resultTitle}</h2>
            <p className="quiz-result-copy">{resultCopy}</p>
            <p className="quiz-result-score">
              {score} <span>/ {total}</span>
            </p>
            <div className="quiz-result-stats">
              <div>
                <span>Accuracy</span>
                <strong>{accuracy}%</strong>
              </div>
              <div>
                <span>Best streak</span>
                <strong>{bestStreak}</strong>
              </div>
              <div>
                <span>Best score</span>
                <strong>{Math.max(bestScore, score)} / {total}</strong>
              </div>
            </div>
            <Button type="button" size="lg" onClick={restart}>
              <RotateCcw size={16} />
              Play again
            </Button>
          </section>
        ) : (
          <>
            <div className="quiz-status-bar">
              <span>Question {index + 1} of {total}</span>
              <div className="quiz-meters">
                <span className="quiz-score-pill">Score {score}</span>
                <span className="quiz-score-pill">Streak {streak}</span>
              </div>
            </div>
            <div
              className="quiz-progress"
              role="progressbar"
              aria-label="Quiz progress"
              aria-valuemin={1}
              aria-valuemax={total}
              aria-valuenow={index + 1}
            >
              <span style={{ width: progress + '%' }} />
            </div>

            <section className="quiz-card" aria-labelledby="quiz-question">
              <div className={'quiz-art' + (answered ? '' : ' is-hidden')}>
                <span className="card-number">{answered ? formatId(question.target.id) : '???'}</span>
                <PokemonArtwork src={question.target.image} id={question.target.id} eager />
              </div>
              <div className="quiz-body">
                <h2 className="quiz-question" id="quiz-question">
                  {answered
                    ? (isCorrect ? 'Correct, it is ' + formatName(question.target.name) + '.' : 'It was ' + formatName(question.target.name) + '.')
                    : 'Which Pokémon is this?'}
                </h2>

                <div className="quiz-options" role="group" aria-label="Answer choices">
                  {question.options.map((option, optionIndex) => {
                    const correctOption = answered && option.id === question.target.id;
                    const wrongPick = answered && option.id === selectedId && option.id !== question.target.id;
                    const stateClass = correctOption
                      ? ' is-correct'
                      : wrongPick
                        ? ' is-wrong'
                        : answered
                          ? ' is-dimmed'
                          : '';
                    return (
                      <button
                        key={option.id}
                        type="button"
                        className={'quiz-option' + stateClass}
                        disabled={answered}
                        onClick={() => selectOption(option.id)}
                      >
                        <span className="quiz-key" aria-hidden="true">{optionIndex + 1}</span>
                        <span>{formatName(option.name)}</span>
                        {correctOption && <Check className="quiz-mark" size={18} strokeWidth={2} aria-hidden="true" />}
                        {wrongPick && <X className="quiz-mark" size={18} strokeWidth={2} aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>

                <div className="quiz-feedback">
                  {answered ? (
                    <p className={isCorrect ? 'quiz-feedback-correct' : 'quiz-feedback-wrong'} role="status">
                      {isCorrect
                        ? 'Nice one. ' + formatName(question.target.name) + ' is correct.'
                        : 'Not quite. ' + formatName(question.target.name) + ' was the answer.'}
                    </p>
                  ) : (
                    <p>Pick one of the four options. Keys 1 to 4 work too.</p>
                  )}
                  {answered && (
                    <Button type="button" variant="primary" onClick={goNext}>
                      {index + 1 >= total ? 'See results' : 'Next question'}
                      <ArrowRight size={16} />
                    </Button>
                  )}
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
