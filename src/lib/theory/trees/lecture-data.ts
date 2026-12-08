/**
 * The data sets and trees of the Decision Trees deck (and the restaurant
 * example of the Machine Learning deck) in the data and tree text formats,
 * exactly as the slides give them. Class order puts the positive class
 * first (it gets the first palette color, and majority ties go to it).
 */

/** Loan data, "Defaulted Borrower" (Decision Trees, slides 5, 16–18, 24, 40–41). */
export const LOAN_DATA = `# Loan data (Decision Trees, slide 5)
id: Tid
classes: Yes, No
Tid, Home Owner, Marital Status, Annual Income, Defaulted Borrower
1, Yes, Single, 125K, No
2, No, Married, 100K, No
3, No, Single, 70K, No
4, Yes, Married, 120K, No
5, No, Divorced, 95K, Yes
6, No, Married, 60K, No
7, Yes, Divorced, 220K, No
8, No, Single, 85K, Yes
9, No, Married, 75K, No
10, No, Single, 90K, Yes
test:
Test, No, Married, 80K, ?`;

/** Decision Tree Model #1 (slide 5; applied to the test record on slides 8–13). */
export const LOAN_MODEL_1 = `# Decision Tree Model #1 (Decision Trees, slide 5)
Home Owner?
  Yes: No
  No: Marital Status?
    Single, Divorced: Annual Income?
      < 80K: No
      > 80K: Yes
    Married: No`;

/** Decision Tree Model #2 (slide 6). */
export const LOAN_MODEL_2 = `# Decision Tree Model #2 (Decision Trees, slide 6)
Marital Status?
  Married: No
  Single, Divorced: Home Owner?
    Yes: No
    No: Annual Income?
      < 80K: No
      > 80K: Yes`;

/** Play Tennis (slides 46–48). */
export const TENNIS_DATA = `# Play Tennis (Decision Trees, slide 46)
classes: Yes, No
Outlook, Temperature, Humidity, Wind, Play?
Sunny, Hot, High, Weak, No
Sunny, Hot, High, Strong, No
Overcast, Hot, High, Weak, Yes
Rain, Mild, High, Weak, Yes
Rain, Cool, Normal, Weak, Yes
Rain, Cool, Normal, Strong, No
Overcast, Cool, Normal, Strong, Yes
Sunny, Mild, High, Weak, No
Sunny, Cool, Normal, Weak, Yes
Rain, Mild, Normal, Weak, Yes
Sunny, Mild, Normal, Strong, Yes
Overcast, Mild, High, Strong, Yes
Overcast, Hot, Normal, Weak, Yes
Rain, Mild, High, Strong, No`;

/** The finished ID3 tree (slide 48). */
export const TENNIS_TREE = `# The finished tree (Decision Trees, slide 48)
Outlook?
  Sunny: Humidity?
    High: No
    Normal: Yes
  Overcast: Yes
  Rain: Wind?
    Weak: Yes
    Strong: No`;

/** Spam (slides 32–33). */
export const SPAM_DATA = `# Spam (Decision Trees, slides 32–33)
id: ID
classes: spam, ham
ID, Suspicious Words, Unknown Sender, Contains Images, Class
376, true, false, true, spam
489, true, true, false, spam
541, true, true, false, spam
693, false, true, true, ham
782, false, false, false, ham
976, false, false, false, ham`;

/**
 * Mammals (slides 49–59; the same table is the training set of slide 75,
 * where Bat and Whale are called mislabeled) with the test set of slide 76.
 * `order:` is the order slides 50–53 evaluate the splits, so the tie at the
 * second level goes to Gives Birth as on slide 58.
 */
export const MAMMAL_DATA = `# Mammal classification (Decision Trees, slides 49 and 75–76)
# order: the order slides 50–53 evaluate the splits
id: Name
classes: Yes, No
order: Gives Birth, 4 legged, Hibernates, Body Temp.
Name, Body Temp., Gives Birth, 4 legged, Hibernates, Class (Mammal?)
Porcupine, Warm, Yes, Yes, Yes, Yes
Cat, Warm, Yes, Yes, No, Yes
Bat, Warm, Yes, No, Yes, No
Whale, Warm, Yes, No, No, No
Salamander, Cold, No, Yes, Yes, No
Komodo Dragon, Cold, No, Yes, No, No
Python, Cold, No, No, Yes, No
Salmon, Cold, No, No, No, No
Eagle, Warm, No, No, No, No
Guppy, Cold, Yes, No, No, No
test:
Human, Warm, Yes, No, No, Yes
Pigeon, Warm, No, No, No, No
Elephant, Warm, Yes, Yes, No, Yes
Leopard Shark, Cold, Yes, No, No, No
Turtle, Cold, No, Yes, No, No
Penguin, Cold, No, No, No, No
Eel, Cold, No, No, No, No
Dolphin, Warm, Yes, No, No, Yes
Spiny Anteater, Warm, No, Yes, Yes, Yes
Gila Monster, Cold, No, Yes, Yes, No`;

/** The finished tree of the complete example (slides 58–59). */
export const MAMMAL_TREE = `# Finishing the tree (Decision Trees, slide 58)
4 legged?
  Yes: Gives Birth?
    Yes: Yes
    No: No
  No: No`;

/**
 * Model M1 (slides 75–78), written with the table's names: the slides draw
 * Body Temperature (Warm-blooded, Cold-blooded), Four-legged, and the leaves
 * Mammals and Non-mammals.
 */
export const MODEL_M1 = `# Model M1 (Decision Trees, slide 75), with the table's names
Body Temp.?
  Warm: Gives Birth?
    Yes: 4 legged?
      Yes: Yes
      No: No
    No: No
  Cold: No`;

/** Model M2 (slides 75–78), written with the table's names. */
export const MODEL_M2 = `# Model M2 (Decision Trees, slide 75), with the table's names
Body Temp.?
  Warm: Gives Birth?
    Yes: Yes
    No: No
  Cold: No`;

/**
 * The restaurant problem (Machine Learning, slides 13–15). The columns carry
 * the attribute names of slides 13 and 15; slide 14 heads them Alt, Bar,
 * Fri, Hun, Pat, Price, Rain, Res, Type, Est.
 */
export const RESTAURANT_DATA = `# Restaurant (Machine Learning, slides 13–14)
# Slide 14 heads the columns Alt, Bar, Fri, Hun, Pat, Price, Rain, Res, Type, Est
id: Example
classes: T, F
Example, Alternate, Bar, Fri/Sat, Hungry, Patrons, Price, Raining, Reservation, Type, WaitEstimate, Wait
X1, T, F, F, T, Some, $$$, F, T, French, 0–10, T
X2, T, F, F, T, Full, $, F, F, Thai, 30–60, F
X3, F, T, F, F, Some, $, F, F, Burger, 0–10, T
X4, T, F, T, T, Full, $, F, F, Thai, 10–30, T
X5, T, F, T, F, Full, $$$, F, T, French, >60, F
X6, F, T, F, T, Some, $$, T, T, Italian, 0–10, T
X7, F, T, F, F, None, $, T, F, Burger, 0–10, F
X8, F, F, F, T, Some, $$, T, T, Thai, 0–10, T
X9, F, T, T, F, Full, $, T, F, Burger, >60, F
X10, T, T, T, T, Full, $$$, F, T, Italian, 10–30, F
X11, F, F, F, F, None, $, F, F, Thai, 0–10, F
X12, T, T, T, T, Full, $, F, F, Burger, 30–60, T`;

/** The restaurant tree (Machine Learning, slide 15): branches No/Yes for T/F. */
export const RESTAURANT_TREE = `# Restaurant tree (Machine Learning, slide 15)
Patrons?
  None: F
  Some: T
  Full: WaitEstimate?
    >60: F
    30–60: Alternate?
      No: Reservation?
        No: Bar?
          No: F
          Yes: T
        Yes: T
      Yes: Fri/Sat?
        No: F
        Yes: T
    10–30: Hungry?
      No: T
      Yes: Alternate?
        No: T
        Yes: Raining?
          No: F
          Yes: T
    0–10: T`;

/**
 * Slide 42's candidate splits as 20 records (10 of class C0, 10 of C1). The
 * slide gives only the class counts per branch; these records match them.
 */
export const CAR_DATA = `# Bias toward many values (Decision Trees, slide 42)
# The slide gives the counts per branch; these 20 records match them.
classes: C0, C1
Own Car, Car Type, Student ID, Class
Yes, Family, c1, C0
Yes, Sports, c2, C0
Yes, Sports, c3, C0
Yes, Sports, c4, C0
Yes, Sports, c5, C0
Yes, Sports, c6, C0
No, Sports, c7, C0
No, Sports, c8, C0
No, Sports, c9, C0
No, Luxury, c10, C0
Yes, Family, c11, C1
Yes, Family, c12, C1
Yes, Family, c13, C1
Yes, Luxury, c14, C1
No, Luxury, c15, C1
No, Luxury, c16, C1
No, Luxury, c17, C1
No, Luxury, c18, C1
No, Luxury, c19, C1
No, Luxury, c20, C1`;

/**
 * Figure 4.20 (slide 95): 15 points, coordinates read from the plot
 * (approximate, ±0.01).
 */
export const FIGURE_4_20_DATA = `# Figure 4.20 (Decision Trees, slide 95); points read from the plot
classes: ○, ▽
x, y, Class
0.15, 0.92, ○
0.09, 0.57, ○
0.30, 0.68, ○
0.39, 0.52, ○
0.45, 0.09, ○
0.67, 0.25, ○
0.92, 0.30, ○
0.07, 0.40, ▽
0.09, 0.11, ▽
0.25, 0.19, ▽
0.35, 0.43, ▽
0.50, 0.37, ▽
0.58, 0.90, ▽
0.75, 0.80, ▽
0.89, 0.55, ▽`;

/** The tree of Figure 4.20 (slide 95). */
export const FIGURE_4_20_TREE = `# Figure 4.20 (Decision Trees, slide 95)
x?
  < 0.43: y?
    < 0.47: ▽
    >= 0.47: ○
  >= 0.43: y?
    < 0.33: ○
    >= 0.33: ▽`;
