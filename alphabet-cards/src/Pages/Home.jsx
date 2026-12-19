import React, { useState, useEffect, useRef } from "react";
import lettersList from "../lettersList";
import RenderLetters from "../components/RenderLetters";
import Word from "../components/Word";
import { randomPage, comboLetters } from "../utils";
import {
  speak,
  speechSupported,
  getSoundEnabled,
  setSoundEnabled,
} from "../speech";

const UNSPLASH_HOME = "https://unsplash.com/?utm_source=alphabet_words&utm_medium=referral";

function Home() {
  const [letter, setLetter] = useState("");
  const [letterWord, setLetterWord] = useState("");
  const [soundOn, setSoundOn] = useState(getSoundEnabled);
  const canSpeak = speechSupported();

  function displayLetter(e) {
    const btnLetter = e.target.value;
    setLetter(btnLetter);
    speak(btnLetter.charAt(0)); // "Aa" -> "A"
  }

  function displayWord(e) {
    const outputWord = e.target.value;
    setLetterWord(outputWord);
    speak(outputWord);
  }

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
  }

  function alphabet(lettersList) {
    return (
      <div key={lettersList.id}>
        <RenderLetters
          id={lettersList.id}
          letter={lettersList.big}
          letters={comboLetters(lettersList.big, lettersList.small)}
          small={lettersList.small}
          setState={displayLetter}
        />
        <Word
          id={lettersList.word_id}
          word={lettersList.word}
          setState={displayWord}
        />
      </div>
    );
  }

  const [res, setRes] = useState("");
  const [error, setError] = useState("");
  const latestWord = useRef("");

  const fetchRequest = async (word) => {
    latestWord.current = word;
    if (!word) return;
    setError("");

    // Reuse a previously fetched image so repeat clicks don't use API quota.
    const cacheKey = `alphabet-img-v2:${word}`; // v2: entries include photographer credit
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        setRes(JSON.parse(cached));
        return;
      }
    } catch (e) {
      // localStorage unavailable or corrupt: fall through to a normal fetch
    }

    setRes("");
    try {
      const response = await fetch(
        `/api/unsplash?query=${encodeURIComponent(word)}&page=${randomPage}&v=2`
      );
      if (!response.ok) {
        let message = `Something went wrong (${response.status}).`;
        try {
          const body = await response.json();
          if (body.error) message = body.error;
        } catch (e) {
          // response wasn't JSON: keep the generic message
        }
        throw new Error(message);
      }
      const data = await response.json();
      if (latestWord.current !== word) return; // a newer word was clicked meanwhile
      const results = data.results || [];
      setRes(results);
      if (!results.length) setError(`No photo found for "${word}".`);
      try {
        if (results.length) localStorage.setItem(cacheKey, JSON.stringify(results));
      } catch (e) {
        // storage full or blocked: ignore
      }
    } catch (err) {
      if (latestWord.current !== word) return;
      setError(err.message);
      setRes([]);
    }
  };

  useEffect(() => {
    fetchRequest(letterWord);
    // fetchRequest only depends on letterWord; re-running on every render would refetch.
  }, [letterWord]);

  return (
    <div className="container">
      <h1>Alphabet & Words</h1>
      {canSpeak && (
        <button
          type="button"
          className="sound-toggle"
          aria-pressed={soundOn}
          onClick={toggleSound}
        >
          {soundOn ? "🔊 Sound on" : "🔇 Sound off"}
        </button>
      )}
      <div className="lettersContainer">{lettersList.map(alphabet)}</div>

      <div className="main">
        {letter.length ? (
          <div className="alpha-block">
            <h2>{letter}</h2>
            {canSpeak && (
              <button
                type="button"
                className="speak-btn"
                aria-label={`Hear the letter ${letter.charAt(0)}`}
                onClick={() => speak(letter.charAt(0), { force: true })}
              >
                🔊
              </button>
            )}
          </div>
        ) : (
          ""
        )}

        {letterWord.length ? (
          <div className="word-block">
            <h3>{letterWord}</h3>
            {canSpeak && (
              <button
                type="button"
                className="speak-btn"
                aria-label={`Hear the word ${letterWord}`}
                onClick={() => speak(letterWord, { force: true })}
              >
                🔊
              </button>
            )}
            <div>
              {res === "" ? (
                <div className="loading">Loading image...</div>
              ) : (
                res.map((val, i) => (
                  <figure key={i} className="photo">
                    <img
                      className="word-img"
                      src={val.urls.small}
                      alt={val.alt_description || letterWord}
                    />
                    {val.credit && (
                      <figcaption className="photo-credit">
                        Photo by{" "}
                        <a href={val.credit.url} target="_blank" rel="noopener noreferrer">
                          {val.credit.name}
                        </a>{" "}
                        on{" "}
                        <a href={UNSPLASH_HOME} target="_blank" rel="noopener noreferrer">
                          Unsplash
                        </a>
                      </figcaption>
                    )}
                  </figure>
                ))
              )}
              {error && <h3 role="alert">{error}</h3>}
            </div>
          </div>
        ) : (
          ""
        )}
      </div>
    </div>
  );
}

export default Home;
