'use client';

import Image from 'next/image';
import { LOGO_SIZE_PX, LOGO_URL } from '~/lib/site/brand-assets';
import { storyObjectHref, type StoryObjectId } from '~/lib/story/story-object-ids';
import { ParkedBike } from './parked-bike';
import styles from './rent-steps.module.css';
import { useRentStepsView, type RentStep, type RentStepsProps } from './use-rent-steps-view';

/**
 * The road across the wide board (1440 × 420), as the board draws it, run straight on past both
 * ends so it reaches the edges of a page wider than the board. The scooter rides the same path.
 */
const ROAD_WIDE_PATH =
  'M -620 300 L -60 300 C 160 300, 300 150, 540 160 S 860 330, 1040 290 S 1300 150, 1520 180 L 2080 256';
/**
 * The road down the phone's left side (a 120-unit-wide box drawn at 120 px): the phone board's
 * bends, shifted so the road starts at the top of its box, then the same swing again for as long
 * as the steps run; the box cuts it where they end.
 */
export const ROAD_SIDE_PATH =
  'M 40 32 C 40 172, 64 252, 52 382 S 20 612, 46 752 S 70 992, 40 1132 S 30 1232, 44 1312 S 60 1560, 46 1700 S 22 1940, 44 2080 S 66 2320, 44 2460 S 24 2700, 42 2840';
/** The ring the stamp's words run round, from the left, over the top; its length, less a gap. */
const STAMP_RING_PATH = 'M100 100 m-70 0 a70 70 0 1 1 140 0 a70 70 0 1 1 -140 0';
const STAMP_RING_LENGTH = 436;

/**
 * Frame 4, from one message to the open road (spec §5.4 row 4, board StoryA): a road with three
 * km posts; by each post its step, and the step's object: the sample chat, the contract slip with
 * the passport stamp and the bike parked at the hotel, the key. Below 64rem the road runs down the
 * left and each object follows its text. Objects are decoration (aria-hidden) except the chat, a
 * figure labelled as an example, the contract's words and the stamp, which says what it promises.
 */
export function RentSteps({ spriteUrl, ...props }: RentStepsProps & { spriteUrl: string }) {
  const { title, lead, steps, chat, contract, stamp, hotelTag, keyTag, bike } = props;
  const { ids, stampRef, stampReveal, stampLines, keyNameSize, bikeStyle } =
    useRentStepsView(props);
  const [first, second, third] = steps;
  const object = (id: StoryObjectId) => storyObjectHref(spriteUrl, id);
  const post = (step: RentStep) => (
    <svg
      className={styles.post}
      viewBox="0 0 88 134"
      aria-hidden="true"
      focusable="false"
      data-post=""
    >
      <use href={object('km-post')} />
      <text
        className={styles.postLabel}
        x="38"
        y="42"
        textAnchor="middle"
        fontSize="11"
        fontWeight="800"
        letterSpacing="1.5"
        data-post-label=""
      >
        {step.label}
      </text>
      <text
        className={styles.postNumber}
        x="38"
        y="102"
        textAnchor="middle"
        fontSize="44"
        fontWeight="850"
        data-post-number=""
      >
        {step.number}
      </text>
    </svg>
  );
  const words = (step: RentStep) => (
    <div className={styles.words}>
      <h3 className={styles.stepTitle}>{step.title}</h3>
      <p className={styles.stepText}>{step.text}</p>
    </div>
  );

  return (
    <section className={styles.frame} aria-labelledby={ids.title}>
      <div className={styles.stage}>
        <div className={styles.head}>
          <h2 id={ids.title} className={styles.title}>
            {title}
          </h2>
          <p className={styles.lead}>{lead}</p>
        </div>
        <div className={styles.route}>
          <div className={styles.road} aria-hidden="true">
            <svg className={styles.roadWide} viewBox="0 0 1440 420" focusable="false">
              <path
                className={`${styles.roadLayer} ${styles.roadShadow}`}
                d={ROAD_WIDE_PATH}
                pathLength={1}
                strokeWidth="118"
                transform="translate(0 14)"
              />
              <path
                className={`${styles.roadLayer} ${styles.roadShoulder}`}
                d={ROAD_WIDE_PATH}
                pathLength={1}
                strokeWidth="110"
              />
              <path
                className={`${styles.roadLayer} ${styles.roadAsphalt}`}
                d={ROAD_WIDE_PATH}
                pathLength={1}
                strokeWidth="92"
              />
              <path
                className={styles.roadDashes}
                d={ROAD_WIDE_PATH}
                strokeWidth="3.5"
                strokeDasharray="26 20"
              />
              <use
                className={styles.scooter}
                href={object('scooter')}
                x="-30"
                y="-34"
                width="60"
                height="40"
                style={{ offsetPath: `path('${ROAD_WIDE_PATH}')` }}
              />
            </svg>
            <svg className={styles.roadSide} viewBox="0 0 120 2880" focusable="false">
              <path
                className={`${styles.roadSideLayer} ${styles.roadShadow}`}
                d={ROAD_SIDE_PATH}
                strokeWidth="72"
                transform="translate(0 14)"
              />
              <path
                className={`${styles.roadSideLayer} ${styles.roadShoulder}`}
                d={ROAD_SIDE_PATH}
                strokeWidth="64"
              />
              <path
                className={`${styles.roadSideLayer} ${styles.roadAsphalt}`}
                d={ROAD_SIDE_PATH}
                strokeWidth="46"
              />
              <path
                className={styles.roadSideDashes}
                d={ROAD_SIDE_PATH}
                strokeWidth="3.5"
                strokeDasharray="26 20"
              />
            </svg>
          </div>
          <ol role="list" className={styles.steps}>
            <li className={styles.step}>
              {post(first)}
              {words(first)}
              <figure className={styles.chat} aria-label={chat.label}>
                <div className={styles.chatHead}>
                  <Image
                    className={styles.avatar}
                    src={LOGO_URL}
                    alt=""
                    width={LOGO_SIZE_PX}
                    height={LOGO_SIZE_PX}
                    unoptimized
                  />
                  <span className={styles.shop}>
                    <span className={styles.shopName}>{chat.shopName}</span>
                    <span className={styles.status}>{chat.status}</span>
                  </span>
                </div>
                <div className={styles.messages}>
                  {chat.messages.map((message) => (
                    <p key={message.time} className={styles.bubble} data-from={message.from}>
                      {message.text}
                      <span className={styles.meta}>
                        <span data-time="">{message.time}</span>
                        {message.from === 'guest' && (
                          <svg
                            className={styles.tick}
                            viewBox="0 0 16 10"
                            aria-hidden="true"
                            focusable="false"
                          >
                            <use href={object('tick')} />
                          </svg>
                        )}
                      </span>
                    </p>
                  ))}
                </div>
              </figure>
            </li>
            <li className={styles.step}>
              {post(second)}
              {words(second)}
              <div className={styles.desk}>
                <div className={styles.slip} data-slip="">
                  <p className={styles.slipTitle}>{contract.title}</p>
                  <p className={styles.slipLanguages}>{contract.languages}</p>
                  <span className={styles.slipLines} aria-hidden="true">
                    <span className={styles.slipLine} />
                    <span className={styles.slipLine} />
                    <span className={styles.slipLine} />
                    <span className={styles.slipLine} />
                  </span>
                  <p className={styles.slipCheck}>
                    <svg
                      className={styles.checkBox}
                      viewBox="0 0 18 18"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <use href={object('check')} />
                    </svg>
                    {contract.checked}
                  </p>
                  <svg
                    className={styles.signature}
                    viewBox="0 0 150 46"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <use href={object('signature')} />
                  </svg>
                  <div ref={stampRef} className={styles.stampBox} data-reveal={stampReveal}>
                    <svg
                      className={styles.stamp}
                      viewBox="0 0 200 200"
                      role="img"
                      aria-label={stamp.label}
                    >
                      <defs>
                        <filter id={ids.ink} x="-10%" y="-10%" width="120%" height="120%">
                          <feTurbulence
                            type="fractalNoise"
                            baseFrequency="0.9"
                            numOctaves={2}
                            seed={7}
                            result="noise"
                          />
                          <feColorMatrix
                            in="noise"
                            type="matrix"
                            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.45"
                            result="holes"
                          />
                          <feComposite
                            in="SourceGraphic"
                            in2="holes"
                            operator="in"
                            result="speckled"
                          />
                          <feTurbulence
                            type="fractalNoise"
                            baseFrequency="0.035"
                            numOctaves={2}
                            seed={3}
                            result="warp"
                          />
                          <feDisplacementMap in="speckled" in2="warp" scale="3.5" />
                        </filter>
                        <path id={ids.ring} d={STAMP_RING_PATH} />
                      </defs>
                      <g className={styles.stampInk} filter={`url(#${ids.ink})`}>
                        <circle cx="100" cy="100" r="92" strokeWidth="5" />
                        <circle cx="100" cy="100" r="82" strokeWidth="2" />
                        <circle cx="100" cy="100" r="54" strokeWidth="2" />
                        <text
                          className={styles.stampText}
                          fontSize="15.5"
                          fontWeight="850"
                          letterSpacing="2.2"
                        >
                          <textPath href={`#${ids.ring}`} textLength={STAMP_RING_LENGTH}>
                            {stamp.ring}
                          </textPath>
                        </text>
                        {stampLines.map((line) => (
                          <text
                            key={line.y}
                            className={styles.stampText}
                            x="100"
                            y={line.y}
                            textAnchor="middle"
                            fontSize={line.size}
                            fontWeight={line.weight}
                            letterSpacing={line.spacing}
                            data-stamp-line=""
                          >
                            {line.text}
                          </text>
                        ))}
                      </g>
                    </svg>
                  </div>
                </div>
                {bike && (
                  <div className={styles.bike} style={bikeStyle} aria-hidden="true" data-bike="">
                    <ParkedBike src={bike.src} depthSrc={bike.depthSrc} />
                    <span className={styles.hotelTag} data-hotel-tag="">
                      <svg className={styles.tagString} viewBox="0 0 40 30" focusable="false">
                        <use href={object('tag-string')} />
                      </svg>
                      <span className={styles.tagCard}>
                        <span className={styles.tagPlace}>{hotelTag.place}</span>
                        <span className={styles.tagTime}>{hotelTag.time}</span>
                      </span>
                    </span>
                  </div>
                )}
              </div>
            </li>
            <li className={styles.step}>
              {post(third)}
              {words(third)}
              <svg
                className={styles.key}
                viewBox="0 0 260 160"
                aria-hidden="true"
                focusable="false"
                data-key=""
              >
                <use href={object('key')} />
                <g transform="rotate(14 54 88)">
                  <text
                    className={styles.keyName}
                    x="12"
                    y="119"
                    fontSize={keyNameSize}
                    fontWeight="900"
                    letterSpacing="0.6"
                    data-key-name=""
                  >
                    {keyTag.name}
                  </text>
                  <text
                    className={styles.keyPlace}
                    x="12"
                    y="133"
                    fontSize="10.5"
                    fontWeight="700"
                    data-key-place=""
                  >
                    {keyTag.place}
                  </text>
                </g>
              </svg>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
