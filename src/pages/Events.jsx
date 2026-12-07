import { ExhibitList } from '../components/ExhibitList.jsx';
import { EXHIBITS_BY_PAGE } from '../data/content.js';

export default function Events({ isLightweight }) {
  return <ExhibitList {...EXHIBITS_BY_PAGE.events} isLightweight={isLightweight} />;
}
