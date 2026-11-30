## Step 1: Write Down What You Were Given

U = {1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13, 15}, A = {1, 3, 5, 8, 9}, B = {2, 3, 4, 7, 9, 13}. U has 12 members, A has 5 and B has 6.

## Step 2: Find the Overlap A ∩ B

Go through A one member at a time and keep only those that are also in B: 1 is not in B, 3 is, 5 is not, 8 is not, 9 is. So A ∩ B = {3, 9}, two members.

## Step 3: Take Everything in U That Is Not in the Overlap

The prime means everything in U except the set it is written on. So (A ∩ B)' is all 12 members of U with 3 and 9 removed: {1, 2, 4, 5, 6, 7, 8, 11, 13, 15}. Count them: 12 - 2 = 10 members.

## Step 4: Check the Other Side of the Rule

A' = everything in U not in A = {2, 4, 6, 7, 11, 13, 15} (7 members). B' = everything in U not in B = {1, 5, 6, 8, 11, 15} (6 members). The union A' ∪ B' keeps every member of either one, which is {1, 2, 4, 5, 6, 7, 8, 11, 13, 15} again - the same 10 members.

## Step 5: Read the Answer

The list is {1, 2, 4, 5, 6, 7, 8, 11, 13, 15}, so (A ∩ B)' = A' ∪ B', which is the second form of De Morgan's law.

Two wrong answers to watch for: {3, 9} is the overlap itself, and {6, 11, 15} is (A ∪ B)', not (A ∩ B)'.
