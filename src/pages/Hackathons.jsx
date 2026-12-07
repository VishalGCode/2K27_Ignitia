import { ExhibitList } from '../components/ExhibitList.jsx';
import { EXHIBITS_BY_PAGE } from '../data/content.js';

export default function Hackathons({ isLightweight }) {
  return <ExhibitList {...EXHIBITS_BY_PAGE.hackathons} isLightweight={isLightweight} />;
}
