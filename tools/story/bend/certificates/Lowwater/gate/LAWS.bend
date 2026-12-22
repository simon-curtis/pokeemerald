import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(18, 27, 40, 36, 12568, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(19, 27, 40, 36, 12569, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(18, 27, 19, 27) == True{} : Bool}

law cell_2:
  {Model.cell(20, 27, 40, 36, 12569, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(19, 27, 20, 27) == True{} : Bool}

law cell_3:
  {Model.cell(21, 27, 40, 36, 12569, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(20, 27, 21, 27) == True{} : Bool}

law cell_4:
  {Model.cell(22, 27, 40, 36, 12569, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(21, 27, 22, 27) == True{} : Bool}

law cell_5:
  {Model.cell(23, 27, 40, 36, 12569, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(22, 27, 23, 27) == True{} : Bool}

law cell_6:
  {Model.cell(24, 27, 40, 36, 12569, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(23, 27, 24, 27) == True{} : Bool}

law cell_7:
  {Model.cell(25, 27, 40, 36, 12569, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(24, 27, 25, 27) == True{} : Bool}

law cell_8:
  {Model.cell(26, 27, 40, 36, 12570, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(25, 27, 26, 27) == True{} : Bool}

law cell_9:
  {Model.cell(27, 27, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(26, 27, 27, 27) == True{} : Bool}

law cell_10:
  {Model.cell(28, 27, 40, 36, 12576, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(27, 27, 28, 27) == True{} : Bool}

law cell_11:
  {Model.cell(28, 26, 40, 36, 12576, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(28, 27, 28, 26) == True{} : Bool}

law cell_12:
  {Model.cell(28, 25, 40, 36, 12576, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(28, 26, 28, 25) == True{} : Bool}

law cell_13:
  {Model.cell(28, 24, 40, 36, 12576, 0, False{}) == True{} : Bool}

law step_13:
  {Model.adjacent(28, 25, 28, 24) == True{} : Bool}

law cell_14:
  {Model.cell(28, 23, 40, 36, 12576, 0, False{}) == True{} : Bool}

law step_14:
  {Model.adjacent(28, 24, 28, 23) == True{} : Bool}

law cell_15:
  {Model.cell(28, 22, 40, 36, 12576, 0, False{}) == True{} : Bool}

law step_15:
  {Model.adjacent(28, 23, 28, 22) == True{} : Bool}

law cell_16:
  {Model.cell(28, 21, 40, 36, 12576, 0, False{}) == True{} : Bool}

law step_16:
  {Model.adjacent(28, 22, 28, 21) == True{} : Bool}

law cell_17:
  {Model.cell(28, 20, 40, 36, 12576, 0, False{}) == True{} : Bool}

law step_17:
  {Model.adjacent(28, 21, 28, 20) == True{} : Bool}

law cell_18:
  {Model.cell(28, 19, 40, 36, 12576, 0, False{}) == True{} : Bool}

law step_18:
  {Model.adjacent(28, 20, 28, 19) == True{} : Bool}

law cell_19:
  {Model.cell(28, 18, 40, 36, 12576, 0, False{}) == True{} : Bool}

law step_19:
  {Model.adjacent(28, 19, 28, 18) == True{} : Bool}

law cell_20:
  {Model.cell(28, 17, 40, 36, 12576, 0, False{}) == True{} : Bool}

law step_20:
  {Model.adjacent(28, 18, 28, 17) == True{} : Bool}

law cell_21:
  {Model.cell(28, 16, 40, 36, 12576, 0, False{}) == True{} : Bool}

law step_21:
  {Model.adjacent(28, 17, 28, 16) == True{} : Bool}

law cell_22:
  {Model.cell(28, 15, 40, 36, 12577, 0, False{}) == True{} : Bool}

law step_22:
  {Model.adjacent(28, 16, 28, 15) == True{} : Bool}

law cell_23:
  {Model.cell(28, 14, 40, 36, 12577, 0, False{}) == True{} : Bool}

law step_23:
  {Model.adjacent(28, 15, 28, 14) == True{} : Bool}

law cell_24:
  {Model.cell(28, 13, 40, 36, 12569, 0, False{}) == True{} : Bool}

law step_24:
  {Model.adjacent(28, 14, 28, 13) == True{} : Bool}

law cell_25:
  {Model.cell(28, 12, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_25:
  {Model.adjacent(28, 13, 28, 12) == True{} : Bool}
