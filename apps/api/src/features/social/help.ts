/** A help: what a Member does for the Carogotchi of another, three times a day (AD-91 to AD-94). */
import type { HelpRequest, HelpResponse } from '@caromagotchi/contracts/interactions';
import type { JudgedCarogotchi, People, Services } from '../care/command-parts';

/**
 * In this order: whose screen it is, whether the rules accept it and whether the Member has any help
 * left today. A refusal saves nothing.
 */
export async function help(
  _services: Services,
  _people: People,
  _judged: JudgedCarogotchi,
  _request: HelpRequest,
): Promise<HelpResponse> {
  throw new Error('not implemented');
}
