import { ExhibitList } from '../components/ExhibitList.jsx';
import { EXHIBITS_BY_PAGE } from '../data/content.js';

export default function Workshops({ isLightweight }) {
  return <ExhibitList {...EXHIBITS_BY_PAGE.workshops} isLightweight={isLightweight} />;
}
