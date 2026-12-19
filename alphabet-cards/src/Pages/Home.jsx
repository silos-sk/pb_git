import React, { useState, useEffect } from "react";
import lettersList from "../lettersList";
import RenderLetters from "../components/RenderLetters";
import Word from "../components/Word";
import { randomNum, comboLetters } from "../index";

function Home() {
  const [letter, setLetter] = useState("");
  const [letterWord, setLetterWord] = useState("");

  function displayLetter(e) {
    const btnLetter = e.target.value;
    setLetter(btnLetter);
  }

  function displayWord(e) {
    const outputWord = e.target.value;
    setLetterWord(outputWord);
  }

  function alphabet(lettersList) {
    return (
      <div>
        <RenderLetters
          id={lettersList.id}
          key={lettersList.id}
          letter={lettersList.big}
          letters={comboLetters(lettersList.big, lettersList.small)}
          small={lettersList.small}
          setState={displayLetter}

        />
        <Word
          id={lettersList.word_id}
          key={lettersList.word_id}
          word={lettersList.word}
          setState={displayWord}
        />
      </div>
    );
  }

  const [res, setRes] = useState("");
  const [error, setError] = useState("");
  const Access_Key = process.env.REACT_APP_UNSPLASH_KEY;

  const fetchRequest = async (word) => {
    if (!word) return; // Unsplash rejects empty queries (400)
    setError("");

    // Reuse a previously fetched image so repeat clicks don't use API quota.
    const cacheKey = `alphabet-img:${word}`;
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
    if (!Access_Key) {
      setError("Image service is not configured.");
      setRes([]);
      return;
    }
    try {
      const response = await fetch(
        `https://api.unsplash.com/search/photos?page=${randomNum}&per_page=1&orientation=landscape&query=${encodeURIComponent(word)}&client_id=${Access_Key}`
      );
      if (response.status === 403 || response.status === 429) {
        throw new Error("Photo limit reached. Please try again in an hour.");
      }
      if (!response.ok) throw new Error(`Unsplash error ${response.status}`);
      const dataJ = await response.json();
      const results = dataJ.results || [];
      setRes(results);
      try {
        if (results.length) localStorage.setItem(cacheKey, JSON.stringify(results));
      } catch (e) {
        // storage full or blocked: ignore
      }
    } catch (err) {
      setError(err.message);
      setRes([]);
    }
  };
  useEffect(() => {
    fetchRequest(letterWord);
    // fetchRequest only depends on letterWord; re-running on every render would refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letterWord]);

  return (
    <div className="container">
      <h1>Alphabet & Words</h1>
      <div className="lettersContainer">{lettersList.map(alphabet)}</div>

      <div className="main">
        {letter.length ? (
          <div className="alpha-block">
            <h2>{letter}</h2>
          </div>
        ) : (
          ""
        )}

        {letterWord.length ? (
          <div className="word-block">
            <h3>{letterWord}</h3>
            <div>
              {res === "" ? (
                <div className="loading">Loading image...</div>
              ) : (
                res.map((val) => {
                  return (
                    <>
                      <img
                        className="word-img"
                        src={val.urls.small}
                        alt={val.alt_description || letterWord}
                      />
                    </>
                  );
                })
              )}
              {error && <h3>{error}</h3>}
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
