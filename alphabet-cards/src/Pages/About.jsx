import React from 'react';
import Card from '@mui/material/Card';

const About = () => {
  return (
    <div>
      <Card className="about">
        <h1>About the App</h1>
        <img src="/about-animals.svg" alt="Animal paw print" />
        <div className="about-content">
        <p>The Animal Alphabet & Words App is created using React with the following skills and dependencies:</p>
        <ul>
          <li>Function Components</li>
          <li>useState and useEffect Hooks</li>
          <li>React Router</li>
          <li>Error Handling</li>
         <li>Fetch API call:</li>
          <ul>
          <li>A Netlify Function that keeps the API key private</li>
          <li>External Unsplash API (photos are credited to their photographers)</li>
            </ul>
          <li>Reading aloud with the browser's speech synthesis</li>
          <li>Vite for building, Vitest for testing</li>
          <li>Usage of CSS Framework: Material UI</li>
          <li>Usage of GitHub repository</li>
        </ul>
        <p>&copy;2022 Shaira Silos | PurpleBeard - Frontend Dev Bootcamp</p>
        </div>
        </Card>
      </div>
  )
}

export default About;