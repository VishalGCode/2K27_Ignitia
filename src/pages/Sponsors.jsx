import { ExhibitList } from '../components/ExhibitList.jsx';
import { EXHIBITS_BY_PAGE } from '../data/content.js';

export default function Sponsors({ isLightweight }) {
  return <ExhibitList {...EXHIBITS_BY_PAGE.sponsors} isLightweight={isLightweight} />;
}
