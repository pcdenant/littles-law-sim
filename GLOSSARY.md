# Little's Law Simulator

An interactive simulator that shows how WIP, Throughput and Cycle Time constrain each other, for coaching sessions and executive conversations.

## Language

**Cycle Time**:
The time between an item entering the system and leaving it.
_Avoid_: Lead time

**Age**:
The time an item has already spent in the system, always in **Days**. An item's **Age** when it leaves is its **Cycle Time**.

**Target Cycle Time**:
The longest **Cycle Time** the user considers acceptable for their own system, always in **Days** whatever the **Time Unit** displayed. The simulator opens with an example, labelled as such, until the user replaces it. It never judges a **Cycle Time** without a target.

**Maximum WIP**:
The most items the system can hold at its current **Throughput** while still meeting the **Target Cycle Time**.
_Avoid_: WIP limit

**Throughput**:
The rate at which items leave the system. It is a property of the system: expressing it in another **Time Unit** never changes it.

**Time Unit**:
The day, week or month in which **Throughput** and **Cycle Time** are expressed. A week is 7 **Days** and a month is 30 **Days**.

**Day**:
A calendar day, weekends included.
_Avoid_: Working day, business day
