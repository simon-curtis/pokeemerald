import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(10, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 11, 10, 11) == True{} : Bool}

law cell_2:
  {Model.cell(11, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(10, 11, 11, 11) == True{} : Bool}

law cell_3:
  {Model.cell(12, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(11, 11, 12, 11) == True{} : Bool}

law cell_4:
  {Model.cell(13, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(12, 11, 13, 11) == True{} : Bool}

law cell_5:
  {Model.cell(14, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(13, 11, 14, 11) == True{} : Bool}

law cell_6:
  {Model.cell(15, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(14, 11, 15, 11) == True{} : Bool}

law cell_7:
  {Model.cell(16, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(15, 11, 16, 11) == True{} : Bool}

law cell_8:
  {Model.cell(17, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(16, 11, 17, 11) == True{} : Bool}

law cell_9:
  {Model.cell(18, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(17, 11, 18, 11) == True{} : Bool}

law cell_10:
  {Model.cell(19, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(18, 11, 19, 11) == True{} : Bool}

law cell_11:
  {Model.cell(20, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(19, 11, 20, 11) == True{} : Bool}

law cell_12:
  {Model.cell(21, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(20, 11, 21, 11) == True{} : Bool}

law cell_13:
  {Model.cell(22, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law step_13:
  {Model.adjacent(21, 11, 22, 11) == True{} : Bool}

law cell_14:
  {Model.cell(22, 10, 28, 24, 12753, 0, False{}) == True{} : Bool}

law step_14:
  {Model.adjacent(22, 11, 22, 10) == True{} : Bool}

law cell_15:
  {Model.cell(22, 9, 28, 24, 12289, 0, False{}) == True{} : Bool}

law step_15:
  {Model.adjacent(22, 10, 22, 9) == True{} : Bool}

law cell_16:
  {Model.cell(22, 8, 28, 24, 12801, 0, False{}) == True{} : Bool}

law step_16:
  {Model.adjacent(22, 9, 22, 8) == True{} : Bool}
